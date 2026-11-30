import { Alert } from 'react-native';
import type { NotificationResponse } from 'expo-notifications';
import { handleWaterNotificationResponse, WATER_ACTION_CATEGORY, WATER_OUNCE_ACTION_CATEGORY, WATER_CUSTOM_ACTION, WATER_SNOOZE_ACTION } from '../src/core/notifications/notification-actions';
import { supportsNativeWaterActions, syncWaterWidgets } from '../src/core/widgets/widget-sync';
import { flushAppStore } from '../src/store/useAppStore';

const mockState = { isOnboarded: true, waterDataEpoch: 'epoch-1', consumed: 0, dailyGoal: 2000,
  notificationActionReceipts: [] as string[], importExternalWater: jest.fn(), setShowQuickAddModal: jest.fn(), rememberNotificationAction: jest.fn() };
jest.mock('../src/store/useAppStore', () => ({ useAppStore: { getState: () => mockState },
  ensureAppStoreHydrated: jest.fn(async () => {}), flushAppStore: jest.fn(async () => {}) }));
jest.mock('../src/core/widgets/widget-sync', () => ({ supportsNativeWaterActions: jest.fn(() => false), syncWaterWidgets: jest.fn(async () => {}) }));
jest.mock('../src/i18n', () => ({ t: (key: string) => key }));
const response = (text = '330', action = WATER_CUSTOM_ACTION): NotificationResponse => ({
  actionIdentifier: action, userText: text, notification: { date: 1700000000000, request: { identifier: 'hydra-reminder-1', trigger: null,
    content: { title: null, subtitle: null, body: null, sound: null,
      categoryIdentifier: WATER_ACTION_CATEGORY, data: { type: 'reminder', waterDataEpoch: 'epoch-1' } } } },
} as NotificationResponse);
beforeEach(() => {
  jest.clearAllMocks(); mockState.isOnboarded = true; mockState.waterDataEpoch = 'epoch-1'; mockState.notificationActionReceipts = [];
  jest.mocked(supportsNativeWaterActions).mockReturnValue(false);
  mockState.rememberNotificationAction.mockImplementation(id => { mockState.notificationActionReceipts.push(id); });
});
afterEach(() => jest.restoreAllMocks());

it('interprets an ounce action using its delivered category, not a later app preference', async () => {
  const ounce = response('8'); ounce.notification.request.content.categoryIdentifier = WATER_OUNCE_ACTION_CATEGORY;
  await handleWaterNotificationResponse(ounce, jest.fn());
  expect(mockState.importExternalWater).toHaveBeenLastCalledWith(expect.objectContaining({ amount: 236.59 }));
  await handleWaterNotificationResponse(response('8'), jest.fn());
  expect(mockState.importExternalWater).toHaveBeenLastCalledWith(expect.objectContaining({ amount: 8 }));
});

it.each([['180',180],['330',330],['475',475],['125,5',125.5],['250.25',250.25]])('accepts a custom %s ml, not just a fixed cup', async (text, amount) => {
  await handleWaterNotificationResponse(response(text as string), jest.fn());
  expect(mockState.importExternalWater).toHaveBeenCalledWith(expect.objectContaining({ amount, source: 'notification', epoch: 'epoch-1' }));
  expect(flushAppStore).toHaveBeenCalledTimes(1);
});
it.each(['', 'abc', '-1', '0', '5001', '1e3', '330 ml'])('does not add water for invalid input %s', async text => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await handleWaterNotificationResponse(response(text), jest.fn());
  expect(mockState.importExternalWater).not.toHaveBeenCalled();
  expect(mockState.setShowQuickAddModal).toHaveBeenCalledWith(true);
});
it('does not double-credit the water already journalled by native iOS', async () => {
  jest.mocked(supportsNativeWaterActions).mockReturnValue(true);
  await handleWaterNotificationResponse(response(), jest.fn());
  expect(syncWaterWidgets).toHaveBeenCalledTimes(1); expect(mockState.importExternalWater).not.toHaveBeenCalled();
});
it('does not replay a notification from before a reset', async () => {
  mockState.waterDataEpoch = 'new-epoch';
  await handleWaterNotificationResponse(response(), jest.fn());
  expect(mockState.importExternalWater).not.toHaveBeenCalled(); expect(syncWaterWidgets).not.toHaveBeenCalled();
});
it('ignores unrelated notifications and requires a completed profile', async () => {
  const unrelated = response(); unrelated.notification.request.content.categoryIdentifier = 'other';
  expect(await handleWaterNotificationResponse(unrelated, jest.fn())).toBe(false);
  mockState.isOnboarded = false; await handleWaterNotificationResponse(response(), jest.fn());
  expect(mockState.importExternalWater).not.toHaveBeenCalled();
});
it('deduplicates snooze responses using a persisted delivery identifier', async () => {
  const snooze = jest.fn(async () => {});
  await handleWaterNotificationResponse(response('', WATER_SNOOZE_ACTION), snooze);
  await handleWaterNotificationResponse(response('', WATER_SNOOZE_ACTION), snooze);
  expect(snooze).toHaveBeenCalledTimes(1);
});
