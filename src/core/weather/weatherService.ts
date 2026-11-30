import { Platform } from 'react-native';
import AppleWeather from '../../../modules/hydra-weather';
import type { HourlyWeatherPoint } from '../ai/weatherExposureEngine';
import { isWeatherAttribution, type AppleWeatherAttribution } from './attribution';

export interface WeatherLocation {
  latitude: number;
  longitude: number;
  locationName: string;
}

export interface HourlyWeatherForecast {
  current: HourlyWeatherPoint;
  // Compatibility with the retired exposure planner. Request only conditions
  // actually used by the app, not unused hourly forecasts.
  hourly: HourlyWeatherPoint[];
  timezone: string;
  attribution: AppleWeatherAttribution;
}

export interface CurrentWeather {
  temperature: number;
  humidity: number;
  apparentTemperature: number;
  locationName: string;
}

export class WeatherServiceError extends Error {
  constructor(
    message: string,
    public code: 'network' | 'http' | 'invalid-response' | 'not-found' | 'unavailable',
    public status?: number
  ) {
    super(message);
    this.name = 'WeatherServiceError';
  }
}

const REQUEST_TIMEOUT_MS = 20_000;
let requestCounter = 0;

export function isAppleWeatherAvailable(): boolean {
  return Platform.OS === 'ios' && AppleWeather !== null;
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function validCoordinates(latitude: unknown, longitude: unknown): boolean {
  return typeof latitude === 'number' && Number.isFinite(latitude) && Math.abs(latitude) <= 90
    && typeof longitude === 'number' && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

function abortError(): Error {
  const error = new Error('Weather request cancelled');
  error.name = 'AbortError';
  return error;
}

async function nativeRequest(start: (id: string) => Promise<unknown>, signal?: AbortSignal): Promise<unknown> {
  signal?.throwIfAborted();
  if (!isAppleWeatherAvailable()) {
    throw new WeatherServiceError('Apple Weather requires the updated iOS app.', 'unavailable');
  }
  const id = `weather-${Date.now()}-${++requestCounter}`;
  const cancel = () => { void AppleWeather!.cancelRequest(id).catch(() => {}); };
  try {
    return await new Promise<unknown>((resolve, reject) => {
      let settled = false;
      const finish = (error: unknown, value?: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
        if (error) reject(error); else resolve(value);
      };
      const onAbort = () => { cancel(); finish(abortError()); };
      const timer = setTimeout(() => {
        cancel();
        finish(new WeatherServiceError('Apple Weather request timed out.', 'network'));
      }, REQUEST_TIMEOUT_MS);
      signal?.addEventListener('abort', onAbort, { once: true });
      if (signal?.aborted) { onAbort(); return; }
      Promise.resolve().then(() => settled ? undefined : start(id))
        .then(value => finish(null, value), error => finish(error));
    });
  } catch (error) {
    if (error instanceof WeatherServiceError || (error instanceof Error && error.name === 'AbortError')) throw error;
    if (object(error).code === 'ERR_CITY_NOT_FOUND') {
      throw new WeatherServiceError('City not found.', 'not-found');
    }
    throw new WeatherServiceError('Apple Weather is temporarily unavailable.', 'network');
  }
}

export async function geocodeCity(city: string, signal?: AbortSignal): Promise<WeatherLocation> {
  const query = city.trim();
  if (query.length < 2 || query.length > 120) throw new WeatherServiceError('Invalid city.', 'not-found');
  const result = object(await nativeRequest(id => AppleWeather!.searchCity(id, query), signal));
  if (!validCoordinates(result.latitude, result.longitude)
    || typeof result.locationName !== 'string' || !result.locationName.trim()) {
    throw new WeatherServiceError('Invalid city response.', 'invalid-response');
  }
  return { latitude: result.latitude as number, longitude: result.longitude as number,
    locationName: result.locationName };
}

export async function fetchHourlyWeatherForCoordinates(
  latitude: number, longitude: number, signal?: AbortSignal
): Promise<HourlyWeatherForecast> {
  if (!validCoordinates(latitude, longitude)) throw new WeatherServiceError('Invalid coordinates.', 'invalid-response');
  const result = object(await nativeRequest(id => AppleWeather!.currentWeather(
    id, Math.round(latitude * 100) / 100, Math.round(longitude * 100) / 100
  ), signal));
  const current = object(result.current);
  const values = [current.timestamp, current.temperature, current.humidity, current.apparentTemperature];
  if (!values.every(value => typeof value === 'number' && Number.isFinite(value))
    || (current.timestamp as number) <= 0 || (current.humidity as number) < 0 || (current.humidity as number) > 100
    || !isWeatherAttribution(result.attribution)) {
    throw new WeatherServiceError('Invalid Apple Weather response.', 'invalid-response');
  }
  return {
    current: {
      timestamp: current.timestamp as number,
      temperature: Math.round(current.temperature as number),
      humidity: Math.round(current.humidity as number),
      apparentTemperature: Math.round(current.apparentTemperature as number),
    },
    hourly: [],
    timezone: 'UTC', // Absolute timestamps; no local-time exposure plan is used.
    attribution: result.attribution,
  };
}

export async function fetchHourlyWeatherForCity(
  city: string, signal?: AbortSignal
): Promise<HourlyWeatherForecast & WeatherLocation> {
  const location = await geocodeCity(city, signal);
  const forecast = await fetchHourlyWeatherForCoordinates(location.latitude, location.longitude, signal);
  return { ...forecast, ...location };
}

/** Backwards-compatible helper for existing UI callers. */
export async function fetchCurrentWeatherForCity(city: string, signal?: AbortSignal): Promise<CurrentWeather> {
  const forecast = await fetchHourlyWeatherForCity(city, signal);
  return { ...forecast.current, locationName: forecast.locationName };
}
