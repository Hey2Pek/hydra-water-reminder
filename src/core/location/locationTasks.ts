import * as BackgroundTask from 'expo-background-task';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { ensureAppStoreHydrated, useAppStore } from '../../store/useAppStore';

export const TRAVEL_GEOFENCE_TASK = 'hydra-travel-geofence';
export const DAILY_WEATHER_TASK = 'hydra-daily-weather';

/** Retire previously registered tasks. Never request background permission or read location. */
export async function disableBackgroundLocationTracking(): Promise<void> {
  await ensureAppStoreHydrated();
  try {
    if (process.env.EXPO_OS !== 'web' && await TaskManager.isAvailableAsync()) {
      if (await Location.hasStartedGeofencingAsync(TRAVEL_GEOFENCE_TASK))
        await Location.stopGeofencingAsync(TRAVEL_GEOFENCE_TASK);
      if (await TaskManager.isTaskRegisteredAsync(DAILY_WEATHER_TASK))
        await BackgroundTask.unregisterTaskAsync(DAILY_WEATHER_TASK);
    }
  } finally { useAppStore.getState().setBackgroundLocationEnabled(false); }
}

// Legacy OS callbacks may arrive once after an update, before app launch.
for (const task of [TRAVEL_GEOFENCE_TASK, DAILY_WEATHER_TASK]) {
  if (process.env.EXPO_OS !== 'web' && !TaskManager.isTaskDefined(task)) {
    TaskManager.defineTask(task, async () => {
      try { await disableBackgroundLocationTracking(); }
      catch { return BackgroundTask.BackgroundTaskResult.Failed; }
      return BackgroundTask.BackgroundTaskResult.Success;
    });
  }
}
