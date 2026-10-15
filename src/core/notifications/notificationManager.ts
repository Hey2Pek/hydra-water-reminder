import { t } from '../../i18n';
import { Platform } from 'react-native';
import * as NotificationsModule from 'expo-notifications';
import { useAppStore } from '../../store/useAppStore';
import { getLogicalDate } from '../logical-date';
import { createReminderPlan, goalMetToday, MAX_PENDING_REMINDERS, ownsReminder, remindersEnabled } from './reminder-plan';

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
  static CHANNEL_ID = 'hydration-reminders';
  private static listenerSetup = false;
  private static reminderQueue: Promise<void> = Promise.resolve();
  private static revision = 0;

  static async init(): Promise<void> {
    if (!Notifications) return;
    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync(this.CHANNEL_ID, {
          name: t('Su İçme Hatırlatıcıları'), description: t('Akıllı hidrasyon planı hatırlatıcıları'),
          importance: Notifications.AndroidImportance.DEFAULT,
          vibrationPattern: [0, 250, 250, 250], lightColor: '#A8C7FA',
          // No bundled sound filename: use the system default.
        });
      } catch (error) { console.warn('[NotificationManager] Channel setup failed:', error); }
    }
    if (!this.listenerSetup) {
      this.listenerSetup = true;
      Notifications.addNotificationReceivedListener(() => { this.scheduleDailyReminders(); });
      Notifications.addNotificationResponseReceivedListener(() => { this.scheduleDailyReminders(); });
    }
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
      const requests = await Notifications.getAllScheduledNotificationsAsync();
      if (revision !== this.revision) return;
      const state = useAppStore.getState();
      const allowed = remindersEnabled(state) && await this.checkPermissions();
      if (revision !== this.revision) return;
      if (!allowed || goalMetToday(useAppStore.getState())) await this.dismissPresentedReminders();
      // Leave other features' requests intact and respect iOS's app-wide pending limit.
      const capacity = MAX_PENDING_REMINDERS - requests.filter((request) => !ownsReminder(request)).length;
      const plan = allowed ? createReminderPlan(useAppStore.getState(), new Date(), capacity) : [];
      const desired = new Map(plan.map((reminder) => [reminder.identifier, reminder]));
      const retained = new Set<string>();
      // Keep unchanged native requests: adding a sip should not rebuild 64 alarms.
      for (const request of requests.filter(ownsReminder)) {
        if (revision !== this.revision) return;
        const reminder = desired.get(request.identifier);
        if (reminder && request.content.data?.planVersion === 2 &&
          request.content.data?.logicalDate === reminder.logicalDate &&
          request.content.title === t('Su İçme Hatırlatması 💧') && request.content.body === t(reminder.message)) {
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
            title: t('Su İçme Hatırlatması 💧'), body: t(reminder.message), sound: true,
            data: { type: 'reminder', logicalDate: reminder.logicalDate, planVersion: 2 },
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
