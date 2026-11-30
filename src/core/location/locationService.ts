import * as Location from 'expo-location';
import {
  fetchHourlyWeatherForCity,
  fetchHourlyWeatherForCoordinates,
  type HourlyWeatherForecast,
} from '../weather/weatherService';
import { useAppStore } from '../../store/useAppStore';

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

function assertLocationRequestActive(revision: number, signal?: AbortSignal) {
  signal?.throwIfAborted();
  if (revision !== useAppStore.getState().locationRevision) {
    const error = new Error('Weather preference changed while request was in flight');
    error.name = 'AbortError';
    throw error;
  }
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
  consentRevision?: number;
  signal?: AbortSignal;
  forecast?: HourlyWeatherForecast;
}): Promise<LocationSyncResult> {
  const observedAt = args.observedAt ?? Date.now();
  const consentRevision = args.consentRevision ?? useAppStore.getState().locationRevision;
  assertLocationRequestActive(consentRevision, args.signal);
  const forecast = args.forecast ?? await fetchHourlyWeatherForCoordinates(
      Math.round(args.latitude * 100) / 100,
      Math.round(args.longitude * 100) / 100,
      args.signal
    );
  assertLocationRequestActive(consentRevision, args.signal);
  useAppStore.getState().checkAndResetDay();
  const refreshedState = useAppStore.getState();
  // Foreground weather information only; no location-derived fluid debt.
  const locationChanged = Boolean(refreshedState.lastLocation &&
    (Math.abs(refreshedState.lastLocation.latitude - args.latitude) > 0.15 ||
      Math.abs(refreshedState.lastLocation.longitude - args.longitude) > 0.15));
  if (args.mode) useAppStore.getState().setLocationMode(args.mode);
  useAppStore.getState().applyLocationWeather({
    location: {
      latitude: args.latitude,
      longitude: args.longitude,
      accuracy: args.accuracy ?? null,
      observedAt,
    },
    city: args.city,
    weatherObservedAt: forecast.current.timestamp,
    temperature: forecast.current.temperature,
    humidity: forecast.current.humidity,
    apparentTemperature: forecast.current.apparentTemperature,
    attribution: forecast.attribution,
  });

  return {
    status: 'synced',
    city: args.city ?? refreshedState.userProfile.city,
    temperature: forecast.current.temperature,
    humidity: forecast.current.humidity,
    apparentTemperature: forecast.current.apparentTemperature,
    goalChangeMl: 0,
    locationChanged,
  };
}

export async function requestAndSyncAutomaticLocation(
  signal?: AbortSignal
): Promise<LocationSyncResult> {
  const consentRevision = useAppStore.getState().locationRevision;
  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) return { status: 'services-disabled' };

  let permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted) permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return { status: 'permission-denied' };

  assertLocationRequestActive(consentRevision, signal);
  const position = await getBestCurrentPosition();
  assertLocationRequestActive(consentRevision, signal);
  const city = await detectCity(position.coords.latitude, position.coords.longitude);
  return syncLocationObservation({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    observedAt: position.timestamp,
    city,
    mode: 'automatic',
    consentRevision,
    signal,
  });
}

export async function refreshAutomaticLocationIfAllowed(
  signal?: AbortSignal
): Promise<LocationSyncResult> {
  const consentRevision = useAppStore.getState().locationRevision;
  const permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted) return { status: 'permission-denied' };

  assertLocationRequestActive(consentRevision, signal);
  const position = await getBestCurrentPosition();
  assertLocationRequestActive(consentRevision, signal);
  const city = await detectCity(position.coords.latitude, position.coords.longitude);
  return syncLocationObservation({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    observedAt: position.timestamp,
    city,
    mode: 'automatic',
    consentRevision,
    signal,
  });
}

export async function syncManualCity(
  city: string,
  signal?: AbortSignal
): Promise<LocationSyncResult> {
  const consentRevision = useAppStore.getState().locationRevision;
  const forecast = await fetchHourlyWeatherForCity(city, signal);
  return syncLocationObservation({
    latitude: forecast.latitude,
    longitude: forecast.longitude,
    accuracy: null,
    observedAt: Date.now(),
    city: forecast.locationName,
    mode: 'manual',
    consentRevision,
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
