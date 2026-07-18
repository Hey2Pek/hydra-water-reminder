import { Platform } from 'react-native';
import * as NotificationsModule from 'expo-notifications';
import { useAppStore } from '../../store/useAppStore';

let Notifications: typeof NotificationsModule | null = null;

if (Platform.OS !== 'web') {
  try {
    Notifications = NotificationsModule;
    // Configure how notifications are handled when the app is in the foreground
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (error) {
    console.warn('[NotificationManager] Failed to load expo-notifications:', error);
  }
}

export class NotificationManager {
  static CHANNEL_ID = 'hydration-reminders';
  private static listenerSetup = false;

  /**
   * Unique prefix for daily reminder notification identifiers.
   * Each scheduled notification gets an ID like "hydra-daily-07", "hydra-daily-08", etc.
   */
  private static REMINDER_ID_PREFIX = 'hydra-daily-';

  /**
   * Initializes the notification channel on Android.
   */
  static async init() {
    if (!Notifications) {
      console.log('[NotificationManager] Native notifications are unavailable on this platform.');
      return;
    }

    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync(this.CHANNEL_ID, {
          name: 'Su İçme Hatırlatıcıları',
          description: 'Akıllı hidrasyon planı hatırlatıcıları',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#A8C7FA',
          sound: 'default',
        });
        console.log('[NotificationManager] Channel initialized successfully.');
      } catch (error) {
        console.warn('[NotificationManager] Failed to create Android notification channel:', error);
      }
    }

    // Setup notification response listener (logging only)
    this.setupNotificationListeners();
  }

  /**
   * Sets up listeners for foreground notifications and user taps.
   * No rescheduling needed — daily triggers repeat automatically.
   */
  static setupNotificationListeners() {
    if (this.listenerSetup || !Notifications) return;
    this.listenerSetup = true;

    // When a notification is received while app is in foreground — just log
    Notifications.addNotificationReceivedListener(() => {
      console.log('[NotificationManager] Notification received in foreground.');
    });

    // When user taps on a notification — just log (no reschedule needed with daily triggers)
    Notifications.addNotificationResponseReceivedListener(() => {
      console.log('[NotificationManager] User tapped notification.');
    });
  }

  /**
   * Requests permission to show notifications from the user.
   */
  static async requestPermissions(): Promise<boolean> {
    if (!Notifications) {
      return false;
    }

    try {
      let permissions = await Notifications.getPermissionsAsync();
      if (!this.isPermissionGranted(permissions.status, permissions.ios?.status)) {
        permissions = await Notifications.requestPermissionsAsync();
      }
      return this.isPermissionGranted(permissions.status, permissions.ios?.status);
    } catch (error) {
      console.error('[NotificationManager] Error requesting permissions:', error);
      return false;
    }
  }

  /**
   * Checks if permission to show notifications is already granted.
   */
  static async checkPermissions(): Promise<boolean> {
    if (!Notifications) {
      return false;
    }

    try {
      const permissions = await Notifications.getPermissionsAsync();
      return this.isPermissionGranted(permissions.status, permissions.ios?.status);
    } catch (error) {
      console.error('[NotificationManager] Error checking permissions:', error);
      return false;
    }
  }

  private static isPermissionGranted(status: string, iosStatus?: number): boolean {
    if (status === 'granted') return true;
    if (!Notifications || iosStatus === undefined) return false;

    return [
      Notifications.IosAuthorizationStatus?.AUTHORIZED,
      Notifications.IosAuthorizationStatus?.PROVISIONAL,
      Notifications.IosAuthorizationStatus?.EPHEMERAL,
    ].includes(iosStatus);
  }

  /**
   * Cancels all scheduled notifications.
   */
  static async cancelAll() {
    if (!Notifications) {
      console.log('[NotificationManager] Notifications disabled (Expo Go).');
      return;
    }
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log('[NotificationManager] All scheduled notifications cancelled.');
    } catch (error) {
      console.warn('[NotificationManager] Failed to cancel notifications:', error);
    }
  }

  /**
   * Helper: Parse "HH:mm" string into { hour, minute }.
   */
  private static parseTime(timeStr: string): { hour: number; minute: number } {
    const [h, m] = timeStr.split(':').map(Number);
    return { hour: h, minute: m || 0 };
  }

  /**
   * Helper: Check if a given hour falls within wake-sleep range,
   * correctly handling overnight schedules (e.g., wake=22, sleep=06).
   */
  private static isHourInWakeRange(hour: number, wakeHour: number, sleepHour: number): boolean {
    if (sleepHour > wakeHour) {
      // Normal schedule: wake 07, sleep 23
      return hour >= wakeHour && hour < sleepHour;
    } else {
      // Overnight schedule: wake 22, sleep 06
      return hour >= wakeHour || hour < sleepHour;
    }
  }

  /**
   * Schedules recurring daily hydration reminders using `type: 'daily'` triggers.
   *
   * KEY DESIGN:
   * - Uses `type: 'daily'` triggers which fire every day at the specified hour:minute.
   * - Once scheduled, these notifications repeat FOREVER — even if the app is killed.
   * - No need to reschedule on every water intake or day change.
   * - Only needs to be called when wake/sleep times change, notifications are toggled,
   *   or focus mode is toggled.
   *
   * Strategy:
   * - Cancel all existing scheduled notifications
   * - For each hour in the user's wake→sleep window, schedule a daily recurring notification
   * - Each notification gets a deterministic identifier (e.g., "hydra-daily-07")
   * - iOS supports up to 64 pending local notifications — hourly for 16-18h ≈ well within limit
   */
  static async scheduleDailyReminders() {
    try {
      if (!Notifications) {
        console.log('[NotificationManager] Simulated notification scheduling (disabled in Expo Go).');
        return;
      }

      // 1. Cancel any existing queued notifications to avoid duplicates
      await Notifications.cancelAllScheduledNotificationsAsync();

      // 2. Fetch current app state
      const state = useAppStore.getState();

      // If notifications are disabled, Focus Mode is enabled, or user is not onboarded, suspend reminders
      if (!state.notificationsEnabled || state.focusModeEnabled || !state.isOnboarded) {
        console.log('[NotificationManager] Reminders suspended (notifications disabled, Focus Mode active, or Onboarding incomplete).');
        return;
      }

      const { userProfile } = state;
      if (!userProfile.wakeUpTime || !userProfile.bedTime) return;

      const wake = this.parseTime(userProfile.wakeUpTime);
      const sleep = this.parseTime(userProfile.bedTime || '23:00');

      const messages = [
        'Vücudunuzun suya ihtiyacı var, küçük bir yudum almayı unutma.',
        'Bir bardak su için, vücudunuz teşekkür edecek. 💧',
        'Hidrasyon hedefinize ulaşmak için su içmeye devam edin.',
        'Su molası zamanı! Kendinize iyi bakın. 🌊',
        'Günün temposunu kaybetmeyin — bir yudum su alın.',
        'Sağlıklı kalmanın en basit yolu: su içmek.',
        'Hedefinize az kaldı, bir bardak daha su için!',
        'Unutmayın: düzenli su içmek enerji seviyenizi yükseltir.',
      ];

      let intervalMinutes = 60;
      switch (state.notificationFrequency) {
        case 'high': intervalMinutes = 30; break;
        case 'normal': intervalMinutes = 60; break;
        case 'low': intervalMinutes = 120; break;
        case 'custom':
          intervalMinutes = Math.max(15, Math.round((state.customNotificationInterval || 1.5) * 60));
          break;
      }

      let wakeMinTotal = wake.hour * 60 + wake.minute;
      let sleepMinTotal = sleep.hour * 60 + sleep.minute;
      // Handle overnight active ranges
      if (sleepMinTotal < wakeMinTotal) {
         sleepMinTotal += 24 * 60;
      }

      // Avoid late reminders that can encourage drinking immediately before sleep.
      const reminderEndMinutes = Math.max(
        wakeMinTotal + intervalMinutes,
        sleepMinTotal - 120
      );

      let scheduledCount = 0;

      for (let m = wakeMinTotal; m < reminderEndMinutes; m += intervalMinutes) {
        const d_hour = Math.floor(m / 60) % 24;
        const d_min = m % 60;

        const message = messages[scheduledCount % messages.length];
        const isMorning = m === wakeMinTotal;
        const identifier = `${this.REMINDER_ID_PREFIX}${String(d_hour).padStart(2, '0')}-${String(d_min).padStart(2, '0')}`;

        try {
          await Notifications.scheduleNotificationAsync({
            identifier,
            content: {
              title: isMorning ? 'Günaydın! Güne su ile başlayın 💧' : 'Su İçme Hatırlatması 💧',
              body: isMorning
                ? 'Uyku boyunca vücudunuz su kaybetti. Bir bardak su için!'
                : message,
              sound: true,
              ...(Platform.OS === 'android' && {
                priority: Notifications.AndroidNotificationPriority?.MAX,
                vibrate: [0, 250, 250, 250],
              }),
              data: { type: 'reminder', hour: d_hour, minute: d_min },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DAILY,
              hour: d_hour,
              minute: d_min,
              ...(Platform.OS === 'android' && {
                channelId: this.CHANNEL_ID,
              }),
            } as any,
          });
          scheduledCount++;
          console.log(`[NotificationManager] Daily ${String(d_hour).padStart(2, '0')}:${String(d_min).padStart(2, '0')} → scheduled (id: ${identifier})`);
        } catch (err) {
          console.warn(`[NotificationManager] Failed to schedule daily ${String(d_hour).padStart(2, '0')}:${String(d_min).padStart(2, '0')}:`, err);
        }
      }

      console.log(`[NotificationManager] Total scheduled: ${scheduledCount} recurring daily notifications.`);
    } catch (error) {
      console.error('[NotificationManager] Failed to schedule daily reminders:', error);
    }
  }

  /**
   * @deprecated Use scheduleDailyReminders() instead.
   * Kept for backwards compatibility during migration.
   */
  static async scheduleNextReminder() {
    return this.scheduleDailyReminders();
  }
}
