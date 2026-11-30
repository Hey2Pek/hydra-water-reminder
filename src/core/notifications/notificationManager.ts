import { t } from '../../i18n';
import { Platform } from 'react-native';
import * as NotificationsModule from 'expo-notifications';
import { flushAppStore, useAppStore } from '../../store/useAppStore';
import { getLogicalDate } from '../logical-date';
import { createReminderPlan, goalMetToday, isWithinReminderWindow, MAX_PENDING_REMINDERS, ownsReminder, remindersEnabled, REMINDER_TITLE } from './reminder-plan';
import { handleWaterNotificationResponse, waterActionCategory, WATER_CUSTOM_ACTION, WATER_SNOOZE_ACTION } from './notification-actions';
import { resolveUnits } from '../units';
import { supportsNativeWaterActions, syncWaterWidgets } from '../widgets/widget-sync';

const REMINDER_SOUND = 'hydra_water_drop.wav';
const REMINDER_SOUND_VERSION = 1;

let Notifications: typeof NotificationsModule | null = null;
if (Platform.OS !== 'web') {
  try {
    Notifications = NotificationsModule;
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const state = useAppStore.getState();
        const reminder = ownsReminder(notification.request);
        const date = notification.request.content.data?.logicalDate;
        const show = !reminder || (remindersEnabled(state) && !goalMetToday(state) &&
          (!date || date === getLogicalDate()));
        return { shouldPlaySound: show, shouldSetBadge: false, shouldShowBanner: show, shouldShowList: show };
      },
    });
  } catch (error) {
    console.warn('[NotificationManager] Native notification setup failed:', error);
  }
}

export class NotificationManager {
  // Android channel sounds are immutable: a versioned channel applies the new sound.
  static CHANNEL_ID = 'hydration-reminders-water-v1';
  private static listenerSetup = false;
  private static reminderQueue: Promise<void> = Promise.resolve();
  private static revision = 0;
  private static actionQueue: Promise<void> = Promise.resolve();

  private static async ensureReminderCategory(): Promise<void> {
    if (!Notifications) return;
    // Separate categories keep already delivered ml actions unambiguous even
    // after the user changes their preferred unit to ounces (or vice versa).
    for (const unit of ['ml', 'us-fl-oz']) await Notifications.setNotificationCategoryAsync(waterActionCategory(unit), [
      { identifier: WATER_CUSTOM_ACTION, buttonTitle: t('Miktar gir ({0})', { 0: unit === 'ml' ? 'ml' : 'US fl oz' }),
        textInput: { placeholder: unit === 'ml' ? t('Örn. 330') : t('Örn. 8'), submitButtonTitle: t('Ekle') },
        options: { opensAppToForeground: !supportsNativeWaterActions(), isAuthenticationRequired: true } },
      { identifier: WATER_SNOOZE_ACTION, buttonTitle: t('15 dakika ertele'),
        options: { opensAppToForeground: !supportsNativeWaterActions() } },
    ]);
  }

  static processResponse(response: NotificationsModule.NotificationResponse): Promise<void> {
    this.actionQueue = this.actionQueue.catch(() => {}).then(async () => {
      const handled = await handleWaterNotificationResponse(response, () => this.snoozeReminder(response));
      if (handled) await Notifications?.clearLastNotificationResponseAsync();
      await this.scheduleDailyReminders();
    }).catch(error => { console.warn('[NotificationManager] Action failed; response retained:', error); });
    return this.actionQueue;
  }

  private static async snoozeReminder(response: NotificationsModule.NotificationResponse): Promise<void> {
    if (!Notifications) return;
    const now = new Date(); const date = new Date(now.getTime() + 15 * 60 * 1000);
    const state = useAppStore.getState();
    if (!remindersEnabled(state) || goalMetToday(state, now) || getLogicalDate(date) !== getLogicalDate(now)
      || !isWithinReminderWindow(state, date) || !await this.checkPermissions()) return;
    state.setReminderSnoozedUntil(date.getTime()); await flushAppStore();
    const originalId = response.notification.request.identifier;
    const id = originalId.startsWith('hydra-snooze-') ? originalId : `hydra-snooze-${originalId}`;
    await Notifications.scheduleNotificationAsync({ identifier: id, content: {
      title: t(REMINDER_TITLE), body: t('Küçük bir mola, birkaç yudum su. 💧'), sound: REMINDER_SOUND,
      categoryIdentifier: waterActionCategory(resolveUnits(state.unitPreferences, state.regionalSettings).water),
      data: { type: 'reminder', logicalDate: getLogicalDate(date), snoozed: true, snoozedUntil: date.getTime(),
        waterDataEpoch: state.waterDataEpoch },
    }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date,
      ...(Platform.OS === 'android' ? { channelId: this.CHANNEL_ID } : {}) } });
    await Notifications.dismissNotificationAsync(originalId);
  }

  private static async ensureReminderChannel(): Promise<void> {
    if (!Notifications || Platform.OS !== 'android') return;
    const current = await Notifications.getNotificationChannelAsync(this.CHANNEL_ID);
    const previous = current ?? await Notifications.getNotificationChannelAsync('hydration-reminders');
    await Notifications.setNotificationChannelAsync(this.CHANNEL_ID, {
      name: t('Su İçme Hatırlatıcıları'), description: t('Akıllı hidrasyon planı hatırlatıcıları'),
      importance: previous?.importance ?? Notifications.AndroidImportance.DEFAULT,
      // Preserve a previously silenced channel and its other user-facing settings.
      sound: previous?.sound === null ? null : REMINDER_SOUND,
      vibrationPattern: previous ? previous.vibrationPattern : [0, 250, 250, 250],
      lightColor: previous?.lightColor ?? '#A8C7FA',
      ...(previous ? {
        enableVibrate: previous.enableVibrate, enableLights: previous.enableLights,
        showBadge: previous.showBadge, bypassDnd: previous.bypassDnd,
        lockscreenVisibility: previous.lockscreenVisibility, audioAttributes: previous.audioAttributes,
      } : {}),
    });
  }

  static async init(): Promise<void> {
    if (!Notifications) return;
    try { await this.ensureReminderChannel(); }
    catch (error) { console.warn('[NotificationManager] Channel setup failed:', error); }
    try { await this.ensureReminderCategory(); }
    catch (error) { console.warn('[NotificationManager] Category setup failed:', error); }
    if (!this.listenerSetup) {
      this.listenerSetup = true;
      Notifications.addNotificationReceivedListener(() => { this.scheduleDailyReminders(); });
      Notifications.addNotificationResponseReceivedListener(response => { void this.processResponse(response); });
    }
    try {
      const response = await Notifications.getLastNotificationResponseAsync();
      if (response) await this.processResponse(response);
    } catch (error) { console.warn('[NotificationManager] Last response could not be read:', error); }
  }

  private static isPermissionGranted(status: string, iosStatus?: number): boolean {
    // iOS's granular authorization is authoritative when supplied.
    if (Platform.OS === 'ios' && iosStatus !== undefined && Notifications) {
      return [Notifications.IosAuthorizationStatus.AUTHORIZED, Notifications.IosAuthorizationStatus.PROVISIONAL,
        Notifications.IosAuthorizationStatus.EPHEMERAL].includes(iosStatus);
    }
    return status === 'granted';
  }
  static async requestPermissions(): Promise<boolean> {
    if (!Notifications) return false;
    try {
      let result = await Notifications.getPermissionsAsync();
      if (!this.isPermissionGranted(result.status, result.ios?.status)) result = await Notifications.requestPermissionsAsync();
      return this.isPermissionGranted(result.status, result.ios?.status);
    } catch (error) { console.warn('[NotificationManager] Permission request failed:', error); return false; }
  }
  static async checkPermissions(): Promise<boolean> {
    if (!Notifications) return false;
    try {
      const result = await Notifications.getPermissionsAsync();
      return this.isPermissionGranted(result.status, result.ios?.status);
    } catch (error) { console.warn('[NotificationManager] Permission check failed:', error); return false; }
  }

  /** Serialized with replacements, so a pending schedule cannot undo a cancellation. */
  static cancelAll(): Promise<void> {
    const revision = ++this.revision;
    this.reminderQueue = this.reminderQueue.catch(() => {}).then(async () => {
      if (!Notifications || revision !== this.revision) return;
      try {
        const requests = await Notifications.getAllScheduledNotificationsAsync();
        for (const request of requests.filter(ownsReminder)) await Notifications.cancelScheduledNotificationAsync(request.identifier);
        await this.dismissPresentedReminders();
      } catch (error) { console.warn('[NotificationManager] Cancellation failed:', error); }
    });
    return this.reminderQueue;
  }

  /** Refill a bounded, date-specific queue; never freeze daily intake in a repeating payload. */
  static scheduleDailyReminders(): Promise<void> {
    const revision = ++this.revision;
    this.reminderQueue = this.reminderQueue.catch(() => {}).then(() => this.replaceReminders(revision));
    return this.reminderQueue;
  }

  private static async dismissPresentedReminders() {
    if (!Notifications) return;
    const presented = await Notifications.getPresentedNotificationsAsync();
    for (const notification of presented) {
      if (ownsReminder(notification.request)) await Notifications.dismissNotificationAsync(notification.request.identifier);
    }
  }

  private static async replaceReminders(revision: number): Promise<void> {
    if (!Notifications || revision !== this.revision) return;
    try {
      // Also wait here: startup/channel creation can race the intake reconciliation.
      await this.ensureReminderChannel();
      await this.ensureReminderCategory();
      // A cold launch may already contain water/snooze actions journalled by
      // native iOS. Import them before deciding which alarms should remain.
      if (supportsNativeWaterActions()) await syncWaterWidgets();
      if (revision !== this.revision) return;
      const requests = await Notifications.getAllScheduledNotificationsAsync();
      if (revision !== this.revision) return;
      const state = useAppStore.getState();
      const category = waterActionCategory(resolveUnits(state.unitPreferences, state.regionalSettings).water);
      const allowed = remindersEnabled(state) && await this.checkPermissions();
      if (revision !== this.revision) return;
      if (!allowed || goalMetToday(useAppStore.getState())) await this.dismissPresentedReminders();
      // Leave other features' requests intact and respect iOS's app-wide pending limit.
      const keepSnooze = new Set(requests.filter(request => {
        const until = request.content.data?.snoozedUntil;
        return ownsReminder(request) && allowed && request.content.data?.snoozed === true
          && request.content.categoryIdentifier === category
          && request.content.data?.waterDataEpoch === state.waterDataEpoch
          && typeof until === 'number' && until > Date.now() && !goalMetToday(state)
          && until === state.reminderSnoozedUntil
          && request.content.data?.logicalDate === getLogicalDate() && isWithinReminderWindow(state, new Date(until));
      }).map(request => request.identifier));
      const capacity = MAX_PENDING_REMINDERS - requests.filter((request) => !ownsReminder(request)).length - keepSnooze.size;
      const plan = allowed ? createReminderPlan(useAppStore.getState(), new Date(), capacity) : [];
      const desired = new Map(plan.map((reminder) => [reminder.identifier, reminder]));
      const retained = new Set<string>();
      // Keep unchanged native requests: adding a sip should not rebuild 64 alarms.
      for (const request of requests.filter(ownsReminder)) {
        if (revision !== this.revision) return;
        if (keepSnooze.has(request.identifier)) { retained.add(request.identifier); continue; }
        const reminder = desired.get(request.identifier);
        if (reminder && request.content.data?.planVersion === 2 &&
          request.content.data?.soundVersion === REMINDER_SOUND_VERSION &&
          request.content.categoryIdentifier === category &&
          request.content.data?.waterDataEpoch === state.waterDataEpoch &&
          request.content.data?.logicalDate === reminder.logicalDate &&
          request.content.title === t(REMINDER_TITLE) && request.content.body === t(reminder.message)) {
          retained.add(request.identifier);
        } else await Notifications.cancelScheduledNotificationAsync(request.identifier);
      }
      let scheduled = 0;
      for (const reminder of plan) {
        if (revision !== this.revision) return;
        if (retained.has(reminder.identifier)) continue;
        await Notifications.scheduleNotificationAsync({
          identifier: reminder.identifier,
          content: {
            title: t(REMINDER_TITLE), body: t(reminder.message), sound: REMINDER_SOUND,
            categoryIdentifier: category,
            data: { type: 'reminder', logicalDate: reminder.logicalDate, planVersion: 2,
              soundVersion: REMINDER_SOUND_VERSION, waterDataEpoch: state.waterDataEpoch },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.date,
            ...(Platform.OS === 'android' ? { channelId: this.CHANNEL_ID } : {}),
          },
        });
        scheduled++;
      }
      console.log(`[NotificationManager] Reminders: ${retained.size} retained, ${scheduled} scheduled.`);
    } catch (error) { console.warn('[NotificationManager] Reminder replacement failed:', error); }
  }

  /** @deprecated Use scheduleDailyReminders(). */
  static async scheduleNextReminder() { return this.scheduleDailyReminders(); }
}
