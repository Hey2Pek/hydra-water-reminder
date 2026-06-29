import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { useAppStore } from '../../store/useAppStore';

// Detect if we are running in the standard Expo Go client
const isExpoGo = Constants.appOwnership === 'expo';
let Notifications: any = null;

if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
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
   * Initializes the notification channel on Android.
   */
  static async init() {
    if (!Notifications) {
      console.log('[NotificationManager] Expo Go detected: skipping native channel registration.');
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
          sound: true,
        });
        console.log('[NotificationManager] Channel initialized successfully.');
      } catch (error) {
        console.warn('[NotificationManager] Failed to create Android notification channel:', error);
      }
    }

    // Setup notification response listener (logging only — no rescheduling)
    this.setupNotificationListeners();
  }

  /**
   * Sets up listeners for foreground notifications and user taps.
   * IMPORTANT: These do NOT reschedule — that caused a cancel/reschedule
   * loop that broke background delivery on iOS.
   */
  static setupNotificationListeners() {
    if (this.listenerSetup || !Notifications) return;
    this.listenerSetup = true;

    // When a notification is received while app is in foreground — just log
    Notifications.addNotificationReceivedListener(() => {
      console.log('[NotificationManager] Notification received in foreground.');
    });

    // When user taps on a notification — reschedule for upcoming hours
    Notifications.addNotificationResponseReceivedListener(() => {
      console.log('[NotificationManager] User tapped notification — rescheduling upcoming reminders.');
      // Only reschedule when user explicitly taps (returns to app), not on every delivery
      this.scheduleNextReminder();
    });
  }

  /**
   * Requests permission to show notifications from the user.
   */
  static async requestPermissions(): Promise<boolean> {
    if (!Notifications) {
      console.log('[NotificationManager] Simulated notification permission granted in Expo Go.');
      return true;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      return finalStatus === 'granted';
    } catch (error) {
      console.error('[NotificationManager] Error requesting permissions:', error);
      return false;
    }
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
   * Schedules multiple context-aware hydration notifications in one batch.
   * 
   * Strategy: Schedule up to 8 future notifications at specific time intervals.
   * Each one fires once (repeats: false). This works reliably in background
   * because iOS manages the timers at the system level — no foreground JS needed.
   * 
   * This replaces the old "chain" approach where foreground listener would
   * reschedule after each notification — that breaks when app is backgrounded.
   */
  static async scheduleNextReminder() {
    try {
      if (!Notifications) {
        console.log('[NotificationManager] Simulated notification scheduling (disabled in Expo Go).');
        return;
      }

      // 1. Cancel any existing queued notifications to avoid duplicate spamming
      await Notifications.cancelAllScheduledNotificationsAsync();

      // 2. Fetch current app state
      const state = useAppStore.getState();
      
      // If notifications are disabled, Focus Mode is enabled, or user is not onboarded, suspend reminders
      if (!state.notificationsEnabled || state.focusModeEnabled || !state.isOnboarded) {
        console.log('[NotificationManager] Reminders suspended (notifications disabled, Focus Mode active, or Onboarding incomplete).');
        return;
      }

      const { userProfile, todayLogs, dailyGoal } = state;
      if (!userProfile.wakeUpTime || !userProfile.bedTime) return;

      // 3. If daily target is already covered, do not queue reminders
      if (state.consumed >= dailyGoal) {
        console.log('[NotificationManager] Hydration goal achieved for today! Rest.');
        return;
      }

      // 4. Calculate reminders for upcoming hours
      const now = new Date();
      const safeBedTime = userProfile.bedTime || '23:00';
      const sleepHour = parseInt(safeBedTime.split(':')[0], 10);
      const currentHour = now.getHours();

      // Handle bedtime — if bedTime is after midnight (e.g., "01:00"), 
      // convert to compare properly
      const effectiveSleepHour = sleepHour <= 4 ? sleepHour + 24 : sleepHour;
      const effectiveCurrentHour = currentHour <= 4 ? currentHour + 24 : currentHour;

      // Don't schedule if it's past bedtime
      if (effectiveCurrentHour >= effectiveSleepHour) {
        console.log('[NotificationManager] Past bedtime — no reminders scheduled.');
        return;
      }

      // Schedule up to 8 reminders at 60-minute intervals
      const lastLog = todayLogs.length > 0 ? todayLogs[todayLogs.length - 1].timestamp : null;
      const baseInterval = 60; // minutes between reminders (1 hour)
      const hoursUntilBed = effectiveSleepHour - effectiveCurrentHour;
      const maxReminders = Math.min(8, hoursUntilBed);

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

      let scheduledCount = 0;

      for (let i = 0; i < maxReminders; i++) {
        let delayMinutes: number;

        if (i === 0 && lastLog) {
          // First reminder: based on time since last drink
          const minutesSinceLast = (now.getTime() - lastLog) / 60000;
          delayMinutes = Math.max(baseInterval - minutesSinceLast, 5); // at least 5 min
        } else if (i === 0 && !lastLog) {
          // No drink today — remind in 5 minutes
          delayMinutes = 5;
        } else {
          // Subsequent reminders at regular intervals from now
          delayMinutes = baseInterval * i;
          if (lastLog) {
            const minutesSinceLast = (now.getTime() - lastLog) / 60000;
            const firstDelay = Math.max(baseInterval - minutesSinceLast, 5);
            delayMinutes = firstDelay + baseInterval * i;
          } else {
            delayMinutes = 5 + baseInterval * i;
          }
        }

        const delaySeconds = Math.round(delayMinutes * 60);

        // Don't schedule if it would be past bedtime
        const scheduledTime = new Date(now.getTime() + delaySeconds * 1000);
        const scheduledHour = scheduledTime.getHours();
        const effectiveScheduledHour = scheduledHour <= 4 ? scheduledHour + 24 : scheduledHour;
        if (effectiveScheduledHour >= effectiveSleepHour) {
          break;
        }

        // Don't schedule more than 12 hours ahead
        if (delaySeconds > 12 * 60 * 60) break;

        // iOS requires minimum 60 seconds for timeInterval triggers
        const finalDelaySeconds = Math.max(delaySeconds, 60);
        const message = messages[i % messages.length];

        try {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: i === 0 ? 'Yudum Vakti! 💧' : `Su İçme Hatırlatması 💧`,
              body: message,
              sound: true,
              ...(Platform.OS === 'android' && {
                priority: Notifications.AndroidNotificationPriority?.MAX,
                vibrate: [0, 250, 250, 250],
              }),
              data: { type: 'reminder', index: i },
            },
            trigger: {
              type: 'timeInterval',
              seconds: finalDelaySeconds,
              repeats: false,
              ...(Platform.OS === 'android' && {
                channelId: this.CHANNEL_ID,
              }),
            } as any,
          });
          scheduledCount++;
          console.log(`[NotificationManager] Scheduled reminder ${i}: ${finalDelaySeconds}s from now (${Math.round(finalDelaySeconds / 60)}min)`);
        } catch (err) {
          console.warn(`[NotificationManager] Failed to schedule reminder ${i}:`, err);
        }
      }

      console.log(`[NotificationManager] Scheduled ${scheduledCount} upcoming hydration reminders.`);
    } catch (error) {
      console.error('[NotificationManager] Failed to schedule reminders:', error);
    }
  }
}
