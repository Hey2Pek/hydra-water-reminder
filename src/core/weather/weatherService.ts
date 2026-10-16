import { fetch } from 'expo/fetch';
import type { HourlyWeatherPoint } from '../ai/weatherExposureEngine';

interface GeocodingResponse {
  results?: {
    name: string;
    latitude: number;
    longitude: number;
    admin1?: string;
    country?: string;
  }[];
}

interface ForecastResponse {
  timezone?: string;
  current?: {
    time?: number;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
  };
  hourly?: {
    time?: number[];
    temperature_2m?: number[];
    relative_humidity_2m?: number[];
    apparent_temperature?: number[];
  };
}

export interface WeatherLocation {
  latitude: number;
  longitude: number;
  locationName: string;
}

export interface HourlyWeatherForecast {
  current: {
    timestamp: number;
    temperature: number;
    humidity: number;
    apparentTemperature: number;
  };
  hourly: HourlyWeatherPoint[];
  timezone: string;
}

export interface CurrentWeather {
  temperature: number;
  humidity: number;
  apparentTemperature: number;
  locationName: string;
}

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export class WeatherServiceError extends Error {
  constructor(
    message: string,
    public readonly code: 'network' | 'http' | 'invalid-response' | 'not-found',
    public readonly status?: number
  ) {
    super(message);
    this.name = 'WeatherServiceError';
  }
}

async function readJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) {
      throw new WeatherServiceError(
        `Weather request failed with HTTP ${response.status}`,
        'http',
        response.status
      );
    }
    return response.json() as Promise<T>;
  } catch (error) {
    if (error instanceof WeatherServiceError) throw error;
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new WeatherServiceError('Hava durumu verisine ulaşılamadı.', 'network');
  }
}

export async function geocodeCity(city: string, signal?: AbortSignal): Promise<WeatherLocation> {
  const normalizedCity = city.trim();
  if (normalizedCity.length < 2) {
    throw new WeatherServiceError('Geçerli bir şehir adı girin.', 'not-found');
  }

  const url = `${GEOCODING_URL}?name=${encodeURIComponent(normalizedCity)}&count=1&language=tr&format=json`;
  const response = await readJson<GeocodingResponse>(url, signal);
  const result = response.results?.[0];
  if (!result) {
    throw new WeatherServiceError(`${normalizedCity} için konum bulunamadı.`, 'not-found');
  }

  return {
    latitude: result.latitude,
    longitude: result.longitude,
    locationName: [result.name, result.admin1, result.country].filter(Boolean).join(', '),
  };
}

export async function fetchHourlyWeatherForCoordinates(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<HourlyWeatherForecast> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new WeatherServiceError('Geçersiz konum koordinatları.', 'invalid-response');
  }

  const params = [
    // Apply data minimisation at the network boundary for every caller,
    // including manual-city geocoding and future integrations.
    `latitude=${(Math.round(latitude * 100) / 100).toFixed(2)}`,
    `longitude=${(Math.round(longitude * 100) / 100).toFixed(2)}`,
    'current=temperature_2m,relative_humidity_2m,apparent_temperature',
    'forecast_days=1',
    'timeformat=unixtime',
    'timezone=auto',
  ].join('&');
  const response = await readJson<ForecastResponse>(`${FORECAST_URL}?${params}`, signal);

  const current = response.current;
  const currentTemperature = current?.temperature_2m;
  const currentHumidity = current?.relative_humidity_2m;
  const currentApparent = current?.apparent_temperature;
  if (
    !Number.isFinite(current?.time)
    || !Number.isFinite(currentTemperature)
    || !Number.isFinite(currentHumidity)
    || (currentHumidity as number) < 0 || (currentHumidity as number) > 100
    || !Number.isFinite(currentApparent)
  ) {
    throw new WeatherServiceError('Hava yanıtında güncel değerler eksik.', 'invalid-response');
  }

  const times = response.hourly?.time ?? [];
  const temperatures = response.hourly?.temperature_2m ?? [];
  const humidities = response.hourly?.relative_humidity_2m ?? [];
  const apparentTemperatures = response.hourly?.apparent_temperature ?? [];
  const hourly: HourlyWeatherPoint[] = [];

  for (let index = 0; index < times.length; index += 1) {
    const timestamp = times[index];
    const temperature = temperatures[index];
    const humidity = humidities[index];
    const apparentTemperature = apparentTemperatures[index];
    if (
      humidity < 0 || humidity > 100
      || !Number.isFinite(timestamp)
      || !Number.isFinite(temperature)
      || !Number.isFinite(humidity)
      || !Number.isFinite(apparentTemperature)
    ) continue;

    hourly.push({
      timestamp: timestamp * 1000,
      temperature,
      humidity,
      apparentTemperature,
    });
  }

  return {
    current: {
      timestamp: (current?.time as number) * 1000,
      temperature: Math.round(currentTemperature as number),
      humidity: Math.round(currentHumidity as number),
      apparentTemperature: Math.round(currentApparent as number),
    },
    hourly,
    timezone: response.timezone ?? 'auto',
  };
}

export async function fetchHourlyWeatherForCity(
  city: string,
  signal?: AbortSignal
): Promise<HourlyWeatherForecast & WeatherLocation> {
  const location = await geocodeCity(city, signal);
  const forecast = await fetchHourlyWeatherForCoordinates(
    location.latitude,
    location.longitude,
    signal
  );
  return { ...forecast, ...location };
}

/** Backwards-compatible helper for existing UI callers. */
export async function fetchCurrentWeatherForCity(
  city: string,
  signal?: AbortSignal
): Promise<CurrentWeather> {
  const forecast = await fetchHourlyWeatherForCity(city, signal);
  return {
    temperature: forecast.current.temperature,
    humidity: forecast.current.humidity,
    apparentTemperature: forecast.current.apparentTemperature,
    locationName: forecast.locationName,
  };
}
