import { Alert } from 'react-native';
import type { NotificationResponse } from 'expo-notifications';
import { ensureAppStoreHydrated, flushAppStore, useAppStore } from '../../store/useAppStore';
import { parseDrinkAmount } from '../fluid-intake';
import { parseWaterInput } from '../units';
import { supportsNativeWaterActions, syncWaterWidgets } from '../widgets/widget-sync';
import { t } from '../../i18n';

export const WATER_ACTION_CATEGORY = 'hydra-water-actions-v1';
export const WATER_OUNCE_ACTION_CATEGORY = 'hydra-water-actions-oz-v1';
export function waterActionCategory(unit: string) { return unit === 'us-fl-oz' ? WATER_OUNCE_ACTION_CATEGORY : WATER_ACTION_CATEGORY; }
export const WATER_CUSTOM_ACTION = 'hydra-water-custom';
export const WATER_SNOOZE_ACTION = 'hydra-water-snooze';

export async function handleWaterNotificationResponse(
  response: NotificationResponse, snooze: () => Promise<void>
): Promise<boolean> {
  const request = response.notification.request;
  const data = request.content.data;
  if (data?.openWaterEntry === true) {
    await ensureAppStoreHydrated();
    if (useAppStore.getState().isOnboarded) useAppStore.getState().setShowQuickAddModal(true);
    return true;
  }
  if (![WATER_ACTION_CATEGORY, WATER_OUNCE_ACTION_CATEGORY].includes(request.content.categoryIdentifier ?? '') || data?.type !== 'reminder'
    || ![WATER_CUSTOM_ACTION, WATER_SNOOZE_ACTION].includes(response.actionIdentifier)) return false;
  await ensureAppStoreHydrated();
  const state = useAppStore.getState();
  if (!state.isOnboarded || data.waterDataEpoch !== state.waterDataEpoch) return true;
  if (supportsNativeWaterActions()) {
    // The AppDelegate subscriber already durably handled the iOS action. This
    // path only imports its journal, never credits the same water a second time.
    await syncWaterWidgets();
    return true;
  }
  const date = Number.isFinite(response.notification.date) ? Math.floor(response.notification.date) : 0;
  const id = `notification-${request.identifier}-${date}`;
  if (response.actionIdentifier === WATER_CUSTOM_ACTION) {
    const ounces = request.content.categoryIdentifier === WATER_OUNCE_ACTION_CATEGORY;
    const amount = ounces ? parseWaterInput(response.userText ?? '', 'us-fl-oz') : parseDrinkAmount(response.userText ?? '');
    if (amount === null) {
      state.setShowQuickAddModal(true);
      Alert.alert(t('Miktarı kontrol edin'), t(ounces ? 'Geçerli bir miktar girin (US fl oz).' : '1–5000 ml arasında bir sayı yazın.'));
      return true;
    }
    state.importExternalWater({ id, amount, timestamp: Date.now(), epoch: state.waterDataEpoch,
      goal: state.dailyGoal, source: 'notification' });
    await flushAppStore();
  } else if (!state.notificationActionReceipts.includes(id)) {
    await snooze();
    useAppStore.getState().rememberNotificationAction(id);
    await flushAppStore();
  }
  return true;
}
