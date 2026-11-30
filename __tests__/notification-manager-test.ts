import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { NotificationManager } from '../src/core/notifications/notificationManager';
import { getLogicalDate } from '../src/core/logical-date';
import type { ReminderState } from '../src/core/notifications/reminder-plan';
import { supportsNativeWaterActions, syncWaterWidgets } from '../src/core/widgets/widget-sync';

let mockState: ReminderState & { waterDataEpoch: string };
jest.mock('../src/store/useAppStore', () => ({ useAppStore: { getState: () => mockState } }));
jest.mock('../src/i18n', () => ({ t: (key: string) => `translated:${key}` }));
jest.mock('../src/core/widgets/widget-sync', () => ({ supportsNativeWaterActions: jest.fn(() => false), syncWaterWidgets: jest.fn(async () => {}) }));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(), setNotificationChannelAsync: jest.fn(async () => {}),
  setNotificationCategoryAsync: jest.fn(async () => null),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  clearLastNotificationResponseAsync: jest.fn(async () => {}),
  getNotificationChannelAsync: jest.fn(async () => null),
  addNotificationReceivedListener: jest.fn(), addNotificationResponseReceivedListener: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })), requestPermissionsAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(async () => []), getPresentedNotificationsAsync: jest.fn(async () => []),
  cancelScheduledNotificationAsync: jest.fn(async () => {}), dismissNotificationAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'scheduled'),
  SchedulableTriggerInputTypes: { DATE: 'date' }, AndroidImportance: { DEFAULT: 3 },
  IosAuthorizationStatus: { AUTHORIZED: 2, PROVISIONAL: 3, EPHEMERAL: 4, DENIED: 1 },
}));
const scheduled = jest.mocked(Notifications.scheduleNotificationAsync);
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(new Date(2026, 9, 14, 10, 15));
  jest.clearAllMocks();
  jest.mocked(supportsNativeWaterActions).mockReturnValue(false);
  jest.mocked(syncWaterWidgets).mockReset();
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ status: 'granted' } as any);
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([]);
  jest.mocked(Notifications.getPresentedNotificationsAsync).mockResolvedValue([]);
  jest.mocked(Notifications.getNotificationChannelAsync).mockResolvedValue(null);
  mockState = {
    waterDataEpoch: 'test-water-epoch',
    hasHydrated: true, isOnboarded: true, notificationsEnabled: true, focusModeEnabled: false,
    notificationFrequency: 'normal', customNotificationInterval: 1.5,
    consumed: 0, dailyGoal: 2700, lastResetDate: getLogicalDate(),
    userProfile: { wakeUpTime: '07:00', bedTime: '23:00' },
  };
});
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });
it('migrates old reminders but preserves unrelated requests and their pending budget', async () => {
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([
    { identifier: 'hydra-daily-07-00', content: { data: {} } },
    { identifier: 'random-legacy-id', content: { data: { type: 'reminder' } } },
    { identifier: 'other-feature', content: { data: { type: 'other' } } },
  ] as any);
  await NotificationManager.scheduleDailyReminders();
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('other-feature');
  expect(scheduled).toHaveBeenCalledTimes(63);
  expect(scheduled.mock.calls.every(([request]) => (request.trigger as any).type === 'date')).toBe(true);
  expect(scheduled.mock.calls[0][0].content.body).toContain('translated:');
  expect(scheduled.mock.calls[0][0].content.title).toBe('translated:Bir su molası 💧');
  expect(scheduled.mock.calls.every(([request]) => request.content.sound === 'hydra_water_drop.wav')).toBe(true);
  expect(scheduled.mock.calls.every(([request]) => request.content.data?.soundVersion === 1)).toBe(true);
});
it('clears today at goal completion without disabling tomorrow', async () => {
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([{identifier:'hydra-daily-17',content:{data:{type:'reminder'}}}] as any);
  mockState.consumed = 2700;
  await NotificationManager.scheduleDailyReminders();
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('hydra-daily-17');
  expect(scheduled).toHaveBeenCalled();
  expect(scheduled.mock.calls.every(([request]) => request.content.data?.logicalDate !== getLogicalDate())).toBe(true);
});
it('resumes neutral reminders for an accepted exercise addition and stops them when it is removed', async () => {
  mockState.consumed = 2700;
  mockState.dailyGoal = 2900;
  await NotificationManager.scheduleDailyReminders();
  expect(scheduled.mock.calls.some(([request]) => request.content.data?.logicalDate === getLogicalDate())).toBe(true);
  for (const [request] of scheduled.mock.calls) expect(request.content.body).not.toMatch(/az kaldı|almost|close to/);
  const existing = scheduled.mock.calls.map(([request]) => request);
  scheduled.mockClear();
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue(existing as any);
  mockState.dailyGoal = 2700;
  await NotificationManager.scheduleDailyReminders();
  const todayIds = existing.filter(request => request.content.data?.logicalDate === getLogicalDate()).map(request => request.identifier);
  for (const id of todayIds) expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(id);
  expect(scheduled.mock.calls.every(([request]) => request.content.data?.logicalDate !== getLogicalDate())).toBe(true);
});
it('cancels existing reminders when disabled, without scheduling new ones', async () => {
  mockState.notificationsEnabled = false;
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([{ identifier: 'hydra-daily-07', content: { data: {} } }] as any);
  await NotificationManager.scheduleDailyReminders();
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
  expect(scheduled).not.toHaveBeenCalled();
});
it('does not schedule when OS permission was revoked', async () => {
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ status: 'denied' } as any);
  await NotificationManager.scheduleDailyReminders();
  expect(scheduled).not.toHaveBeenCalled();
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});
it('gives iOS granular denial precedence over generic permission status', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ status: 'granted', ios: { status: 1 } } as any);
  expect(await NotificationManager.checkPermissions()).toBe(false);
});
it('coalesces rapid changes and does not let a queued schedule undo cancellation', async () => {
  const first = NotificationManager.scheduleDailyReminders();
  const last = NotificationManager.cancelAll();
  await Promise.all([first, last]);
  expect(scheduled).not.toHaveBeenCalled();
});
it('suppresses stale or completed-day foreground reminders, not other notifications', async () => {
  const handler = jest.mocked(Notifications.setNotificationHandler).mock.calls[0]?.[0];
  // The module installs the handler before beforeEach clears call history; retain it below.
  expect(handler ?? installedHandler).toBeTruthy();
  const handle = (handler ?? installedHandler)!.handleNotification;
  const notification = (logicalDate: string, type = 'reminder') => ({ request: { identifier: 'test', content: { data: { type, logicalDate } } } } as any);
  expect((await handle(notification(getLogicalDate()))).shouldShowBanner).toBe(true);
  mockState.consumed = 2700;
  expect((await handle(notification(getLogicalDate()))).shouldShowBanner).toBe(false);
  mockState.consumed = 0;
  expect((await handle(notification('2026-10-13'))).shouldShowBanner).toBe(false);
  expect((await handle(notification('2026-10-13', 'other'))).shouldShowBanner).toBe(true);
});
const installedHandler = jest.mocked(Notifications.setNotificationHandler).mock.calls[0][0];
test.each([0,1350,2699])('never sends a near-goal claim for %s ml, including after replacing old alarms',async consumed=>{
  mockState.consumed=consumed;
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([{identifier:'hydra-daily-old',content:{body:'Hedefinize az kaldı, bir bardak daha su için!',data:{type:'reminder'}}}] as any);
  await NotificationManager.scheduleDailyReminders();
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('hydra-daily-old');
  expect(scheduled).toHaveBeenCalled();
  for(const [request] of scheduled.mock.calls)expect(request.content.body).not.toMatch(/az kaldı|close to|almost|bir bardak daha/);
});
it('also schedules target-free neutral notifications through the native bridge',async()=>{
  mockState.dailyGoal=0;await NotificationManager.scheduleDailyReminders();
  expect(scheduled).toHaveBeenCalled();expect(scheduled.mock.calls[0][0].content.data?.logicalDate).toBe(getLogicalDate());
});

it('retains unchanged alarms when an intake record changes below the goal', async () => {
  await NotificationManager.scheduleDailyReminders();
  const existing = scheduled.mock.calls.map(([request]) => request);
  scheduled.mockClear();
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue(existing as any);
  mockState.consumed = 250;
  await NotificationManager.scheduleDailyReminders();
  expect(scheduled).not.toHaveBeenCalled();
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
});
it('replaces outdated-language copy even when the identifier is unchanged', async () => {
  await NotificationManager.scheduleDailyReminders();
  const existing = scheduled.mock.calls.map(([request]) => ({...request,content:{...request.content,body:'old language'}}));
  scheduled.mockClear();
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue(existing as any);
  await NotificationManager.scheduleDailyReminders();
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(existing.length);
  expect(scheduled).toHaveBeenCalledTimes(existing.length);
});

it('replaces old default-sound reminders even if their text and identifiers match', async () => {
  await NotificationManager.scheduleDailyReminders();
  const existing = scheduled.mock.calls.map(([request]) => ({
    ...request, content: { ...request.content, sound: true,
      data: { ...request.content.data, soundVersion: undefined } },
  }));
  scheduled.mockClear();
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue(existing as any);
  await NotificationManager.scheduleDailyReminders();
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(existing.length);
  expect(scheduled).toHaveBeenCalledTimes(existing.length);
  expect(scheduled.mock.calls.every(([request]) => request.content.sound === 'hydra_water_drop.wav')).toBe(true);
});

it('preserves Android channel silence and importance when migrating the sound channel', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.mocked(Notifications.getNotificationChannelAsync).mockImplementation(async (id) =>
    id === 'hydration-reminders' ? { importance: 2, sound: null, enableVibrate: false } as any : null);
  await NotificationManager.init();
  expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
    'hydration-reminders-water-v1', expect.objectContaining({ importance: 2, sound: null, enableVibrate: false }));
});
it('registers an arbitrary-amount text input action and includes the category on each reminder', async () => {
  await NotificationManager.scheduleDailyReminders();
  expect(Notifications.setNotificationCategoryAsync).toHaveBeenCalledWith('hydra-water-actions-v1', expect.arrayContaining([
    expect.objectContaining({ identifier: 'hydra-water-custom', textInput: expect.objectContaining({ submitButtonTitle: 'translated:Ekle' }) }),
    expect.objectContaining({ identifier: 'hydra-water-snooze' }),
  ]));
  expect(scheduled.mock.calls.every(([request]) => request.content.categoryIdentifier === 'hydra-water-actions-v1')).toBe(true);
});
it('imports native water/snooze actions before reconciling alarms on a cold launch', async () => {
  jest.mocked(supportsNativeWaterActions).mockReturnValue(true);
  jest.mocked(syncWaterWidgets).mockImplementation(async () => { mockState.consumed = mockState.dailyGoal; });
  await NotificationManager.scheduleDailyReminders();
  expect(syncWaterWidgets).toHaveBeenCalledTimes(1);
  expect(scheduled.mock.calls.every(([request]) => request.content.data?.logicalDate !== getLogicalDate())).toBe(true);
});
it('keeps a valid snooze within the shared pending budget, but cancels it after goal completion', async () => {
  const until = Date.now() + 15 * 60000; mockState.reminderSnoozedUntil = until;
  const request = { identifier: 'hydra-snooze-test', content: { categoryIdentifier: 'hydra-water-actions-v1',
    data: { type: 'reminder', logicalDate: getLogicalDate(), snoozed: true, snoozedUntil: until, waterDataEpoch: mockState.waterDataEpoch } } };
  jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([request] as any);
  await NotificationManager.scheduleDailyReminders();
  expect(scheduled).toHaveBeenCalledTimes(63); expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith(request.identifier);
  mockState.consumed = mockState.dailyGoal;
  await NotificationManager.scheduleDailyReminders();
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(request.identifier);
});
