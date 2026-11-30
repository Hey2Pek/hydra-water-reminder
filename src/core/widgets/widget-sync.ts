import { Platform } from 'react-native';
import NativeWidgets from '../../../modules/hydra-widgets';
import { ensureAppStoreHydrated, flushAppStore, useAppStore } from '../../store/useAppStore';
import { getLanguage } from '../../i18n';
import { getLogicalDate } from '../logical-date';
import { isExternalWaterEntry } from '../external-water-entry';
import { waterAppearances } from '../../design-system/theme/water-appearances';
import { resolveUnits } from '../units';

export function supportsNativeWaterActions(): boolean {
  return Platform.OS === 'ios' && NativeWidgets?.supportsNativeActions === true;
}

let queue: Promise<void> = Promise.resolve();

export function subscribeWaterWidgetChanges(listener: () => void): { remove(): void } | undefined {
  return supportsNativeWaterActions() ? NativeWidgets!.addListener('onWaterJournalChanged', listener) : undefined;
}

export function syncWaterWidgets(): Promise<void> {
  if (!supportsNativeWaterActions()) return Promise.resolve();
  queue = queue.catch(() => {}).then(async () => {
    await ensureAppStoreHydrated();
    useAppStore.getState().checkAndResetDay();
    const raw: { entries?: unknown; epoch?: unknown; snoozedUntil?: unknown } = JSON.parse(await NativeWidgets!.getPendingEntries());
    if (!raw || !Array.isArray(raw.entries)) throw new Error('Invalid widget water journal.');
    const acknowledged: string[] = [];
    for (const value of raw.entries) {
      if (!isExternalWaterEntry(value)) throw new Error('Invalid widget water entry.');
      if (value.epoch !== useAppStore.getState().waterDataEpoch) continue;
      useAppStore.getState().importExternalWater(value);
      // Includes entries already imported before a crash between commit and ACK.
      acknowledged.push(value.id);
    }
    if (raw.epoch === useAppStore.getState().waterDataEpoch && typeof raw.snoozedUntil === 'number'
      && Number.isFinite(raw.snoozedUntil) && raw.snoozedUntil > Date.now()) {
      useAppStore.getState().setReminderSnoozedUntil(raw.snoozedUntil);
    }
    await flushAppStore(); // Never ACK a widget tap until app storage is durable.
    const state = useAppStore.getState();
    const language = getLanguage();
    const appearance = waterAppearances[state.waterCollection.selected];
    await NativeWidgets!.publish(JSON.stringify({
      epoch: state.waterDataEpoch, date: getLogicalDate(), consumed: state.consumed,
      dailyGoal: state.dailyGoal, baseGoal: state.waterGoalMl, onboarded: state.isOnboarded,
      language, cups: state.customCups.map(cup => ({ name: cup.name, amount: cup.amount })),
      waterUnit: resolveUnits(state.unitPreferences, state.regionalSettings).water,
      appearance: { primary: appearance.water[0], light: appearance.water[1], wave: appearance.wave,
        filledDrop: appearance.drop === 'fill' || appearance.drop === 'duotone' },
      notificationsEnabled: state.notificationsEnabled, focusModeEnabled: state.focusModeEnabled,
      wakeUpTime: state.userProfile.wakeUpTime, bedTime: state.userProfile.bedTime,
      weekendReminderSchedule: state.weekendReminderSchedule,
    }), acknowledged);
  });
  return queue;
}
