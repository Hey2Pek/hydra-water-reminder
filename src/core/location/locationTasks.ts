import * as BackgroundTask from 'expo-background-task';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import {
  ensureAppStoreHydrated,
  flushAppStore,
  getLogicalDate,
  useAppStore,
} from '../../store/useAppStore';
import { syncLocationObservation } from './locationService';

export const TRAVEL_GEOFENCE_TASK = 'hydra-travel-geofence';
export const DAILY_WEATHER_TASK = 'hydra-daily-weather';

const TRAVEL_REGION_ID = 'hydra-current-area';
const TRAVEL_RADIUS_METERS = 20_000;
const BACKGROUND_REFRESH_MINUTES = 60;

async function registerTravelGeofence(latitude: number, longitude: number): Promise<void> {
  await Location.startGeofencingAsync(TRAVEL_GEOFENCE_TASK, [{
    identifier: TRAVEL_REGION_ID,
    latitude,
    longitude,
    radius: TRAVEL_RADIUS_METERS,
    notifyOnEnter: false,
    notifyOnExit: true,
  }]);
}

async function registerDailyWeatherTask(): Promise<void> {
  const registered = await TaskManager.isTaskRegisteredAsync(DAILY_WEATHER_TASK);
  if (!registered) {
    await BackgroundTask.registerTaskAsync(DAILY_WEATHER_TASK, {
      minimumInterval: BACKGROUND_REFRESH_MINUTES,
    });
  }
}

if (process.env.EXPO_OS !== 'web' && !TaskManager.isTaskDefined(TRAVEL_GEOFENCE_TASK)) {
  TaskManager.defineTask(TRAVEL_GEOFENCE_TASK, async ({ data, error }) => {
    if (error) {
      console.warn('[LocationTask] Geofence error:', error.message);
      return;
    }

    const event = data as { eventType?: Location.GeofencingEventType } | undefined;
    if (event?.eventType !== Location.GeofencingEventType.Exit) return;

    try {
      await ensureAppStoreHydrated();
      const state = useAppStore.getState();
      if (!state.backgroundLocationEnabled || state.locationMode !== 'automatic') return;

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      try {
        await syncLocationObservation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          observedAt: position.timestamp,
          mode: 'automatic',
        });
      } finally {
        // Re-center even when weather is temporarily unavailable so a later
        // journey can still produce a new exit event.
        await registerTravelGeofence(position.coords.latitude, position.coords.longitude);
      }
      await flushAppStore();
    } catch (taskError) {
      console.warn('[LocationTask] Travel sync failed:', taskError);
    }
  });
}

if (process.env.EXPO_OS !== 'web' && !TaskManager.isTaskDefined(DAILY_WEATHER_TASK)) {
  TaskManager.defineTask(DAILY_WEATHER_TASK, async () => {
    try {
      await ensureAppStoreHydrated();
      const state = useAppStore.getState();
      if (!state.backgroundLocationEnabled || !state.lastLocation) {
        return BackgroundTask.BackgroundTaskResult.Success;
      }
      if (state.weatherExposurePlan?.date === getLogicalDate()) {
        return BackgroundTask.BackgroundTaskResult.Success;
      }

      await syncLocationObservation({
        ...state.lastLocation,
        observedAt: Date.now(),
        city: state.userProfile.city,
        mode: state.locationMode === 'manual' ? 'manual' : 'automatic',
      });
      await flushAppStore();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch (taskError) {
      console.warn('[LocationTask] Daily weather sync failed:', taskError);
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export type BackgroundLocationEnableResult = 'enabled' | 'denied' | 'unavailable';

export async function enableBackgroundLocationTracking(): Promise<BackgroundLocationEnableResult> {
  if (process.env.EXPO_OS === 'web' || !(await TaskManager.isAvailableAsync())) {
    useAppStore.getState().setBackgroundLocationEnabled(false);
    return 'unavailable';
  }

  const foreground = await Location.getForegroundPermissionsAsync();
  if (!foreground.granted) return 'denied';

  const available = await Location.isBackgroundLocationAvailableAsync();
  if (!available) return 'unavailable';

  let background = await Location.getBackgroundPermissionsAsync();
  if (!background.granted) background = await Location.requestBackgroundPermissionsAsync();
  if (!background.granted) {
    useAppStore.getState().setBackgroundLocationEnabled(false);
    return 'denied';
  }

  const location = useAppStore.getState().lastLocation;
  if (location) await registerTravelGeofence(location.latitude, location.longitude);
  await registerDailyWeatherTask();
  useAppStore.getState().setBackgroundLocationEnabled(true);
  return 'enabled';
}

export async function ensureBackgroundLocationTracking(): Promise<void> {
  const state = useAppStore.getState();
  if (!state.backgroundLocationEnabled || !state.lastLocation || process.env.EXPO_OS === 'web') return;
  if (!(await TaskManager.isAvailableAsync())) return;

  const permission = await Location.getBackgroundPermissionsAsync();
  if (!permission.granted) {
    state.setBackgroundLocationEnabled(false);
    return;
  }

  const geofenceStarted = await Location.hasStartedGeofencingAsync(TRAVEL_GEOFENCE_TASK);
  if (!geofenceStarted) {
    await registerTravelGeofence(state.lastLocation.latitude, state.lastLocation.longitude);
  }
  await registerDailyWeatherTask();
}

export async function disableBackgroundLocationTracking(): Promise<void> {
  try {
    if (process.env.EXPO_OS !== 'web' && await TaskManager.isAvailableAsync()) {
      if (await Location.hasStartedGeofencingAsync(TRAVEL_GEOFENCE_TASK)) {
        await Location.stopGeofencingAsync(TRAVEL_GEOFENCE_TASK);
      }
      if (await TaskManager.isTaskRegisteredAsync(DAILY_WEATHER_TASK)) {
        await BackgroundTask.unregisterTaskAsync(DAILY_WEATHER_TASK);
      }
    }
  } finally {
    // Even if the native unregister call fails, persisted consent is revoked;
    // both task handlers check this flag before reading or sending location.
    useAppStore.getState().setBackgroundLocationEnabled(false);
  }
}
