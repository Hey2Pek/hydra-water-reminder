import * as Location from 'expo-location';
import {
  createDailyExposurePlan,
  distanceBetweenKm,
  reviseExposurePlanForLocation,
} from '../ai/weatherExposureEngine';
import {
  fetchHourlyWeatherForCity,
  fetchHourlyWeatherForCoordinates,
  type HourlyWeatherForecast,
} from '../weather/weatherService';
import { getLogicalDate, useAppStore } from '../../store/useAppStore';

const LOCATION_CHANGE_THRESHOLD_KM = 15;
const LAST_KNOWN_MAX_AGE_MS = 30 * 60 * 1000;

export type LocationSyncStatus = 'synced' | 'permission-denied' | 'services-disabled';

export interface LocationSyncResult {
  status: LocationSyncStatus;
  city?: string;
  temperature?: number;
  humidity?: number;
  apparentTemperature?: number;
  goalChangeMl?: number;
  locationChanged?: boolean;
}

function chooseCity(address?: Location.LocationGeocodedAddress): string | undefined {
  if (!address) return undefined;
  return address.city
    ?? address.district
    ?? address.subregion
    ?? address.region
    ?? undefined;
}

async function detectCity(latitude: number, longitude: number): Promise<string | undefined> {
  try {
    const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
    return chooseCity(addresses[0]);
  } catch {
    return undefined;
  }
}

async function getBestCurrentPosition(): Promise<Location.LocationObject> {
  try {
    return await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  } catch (error) {
    const lastKnown = await Location.getLastKnownPositionAsync({
      maxAge: LAST_KNOWN_MAX_AGE_MS,
      requiredAccuracy: 20_000,
    });
    if (lastKnown) return lastKnown;
    throw error;
  }
}

export async function syncLocationObservation(args: {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  observedAt?: number;
  city?: string;
  mode?: 'automatic' | 'manual';
  signal?: AbortSignal;
  forecast?: HourlyWeatherForecast;
}): Promise<LocationSyncResult> {
  const observedAt = args.observedAt ?? Date.now();
  const forecast = args.forecast ?? await fetchHourlyWeatherForCoordinates(
      args.latitude,
      args.longitude,
      args.signal
    );
  const state = useAppStore.getState();
  state.checkAndResetDay();
  const refreshedState = useAppStore.getState();
  const date = getLogicalDate();
  const previousPlan = refreshedState.weatherExposurePlan;
  const previousLocation = refreshedState.lastLocation;
  const distanceKm = previousLocation
    ? distanceBetweenKm(previousLocation, args)
    : Number.POSITIVE_INFINITY;
  const isNewDay = previousPlan?.date !== date;
  const locationChanged = !isNewDay
    && previousLocation !== null
    && distanceKm >= LOCATION_CHANGE_THRESHOLD_KM;
  const locationName = args.city
    || (locationChanged ? 'Yeni konum' : refreshedState.userProfile.city)
    || 'Konum';

  let plan;
  if (isNewDay || !previousPlan) {
    plan = createDailyExposurePlan({
      date,
      wakeUpTime: refreshedState.userProfile.wakeUpTime,
      bedTime: refreshedState.userProfile.bedTime,
      hourly: forecast.hourly,
      locationName,
      now: observedAt,
    });
  } else if (locationChanged) {
    plan = reviseExposurePlanForLocation({
      existing: previousPlan,
      hourly: forecast.hourly,
      locationName,
      changedAt: observedAt,
      wakeUpTime: refreshedState.userProfile.wakeUpTime,
      bedTime: refreshedState.userProfile.bedTime,
    });
  }

  if (args.mode) useAppStore.getState().setLocationMode(args.mode);
  useAppStore.getState().applyLocationWeather({
    location: {
      latitude: args.latitude,
      longitude: args.longitude,
      accuracy: args.accuracy ?? null,
      observedAt,
    },
    city: args.city,
    temperature: forecast.current.temperature,
    humidity: forecast.current.humidity,
    apparentTemperature: forecast.current.apparentTemperature,
    plan,
  });

  return {
    status: 'synced',
    city: args.city ?? refreshedState.userProfile.city,
    temperature: forecast.current.temperature,
    humidity: forecast.current.humidity,
    apparentTemperature: forecast.current.apparentTemperature,
    goalChangeMl: plan?.revisionDeltaMl ?? 0,
    locationChanged,
  };
}

export async function requestAndSyncAutomaticLocation(
  signal?: AbortSignal
): Promise<LocationSyncResult> {
  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) return { status: 'services-disabled' };

  let permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted) permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return { status: 'permission-denied' };

  const position = await getBestCurrentPosition();
  const city = await detectCity(position.coords.latitude, position.coords.longitude);
  return syncLocationObservation({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    observedAt: position.timestamp,
    city,
    mode: 'automatic',
    signal,
  });
}

export async function refreshAutomaticLocationIfAllowed(
  signal?: AbortSignal
): Promise<LocationSyncResult> {
  const permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted) return { status: 'permission-denied' };

  const position = await getBestCurrentPosition();
  const city = await detectCity(position.coords.latitude, position.coords.longitude);
  return syncLocationObservation({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    observedAt: position.timestamp,
    city,
    mode: 'automatic',
    signal,
  });
}

export async function syncManualCity(
  city: string,
  signal?: AbortSignal
): Promise<LocationSyncResult> {
  const forecast = await fetchHourlyWeatherForCity(city, signal);
  return syncLocationObservation({
    latitude: forecast.latitude,
    longitude: forecast.longitude,
    accuracy: null,
    observedAt: Date.now(),
    city: forecast.locationName,
    mode: 'manual',
    signal,
    forecast,
  });
}

export async function refreshStoredLocation(signal?: AbortSignal): Promise<LocationSyncResult | null> {
  const state = useAppStore.getState();
  if (state.locationMode === 'automatic') {
    return refreshAutomaticLocationIfAllowed(signal);
  }
  if (state.locationMode === 'manual' && state.lastLocation) {
    return syncLocationObservation({
      ...state.lastLocation,
      observedAt: Date.now(),
      city: state.userProfile.city,
      mode: 'manual',
      signal,
    });
  }
  if (state.locationMode === 'manual' && state.userProfile.city) {
    return syncManualCity(state.userProfile.city, signal);
  }
  return null;
}
