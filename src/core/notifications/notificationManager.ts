import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { useAppStore } from '../../store/useAppStore';
import { HydrationEngine } from '../ai/hydrationEngine';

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
   * On standalone builds, the 'water_droplet.wav' sound must be placed in:
   * Android: android/app/src/main/res/raw/water_droplet.wav
   * iOS: bundled in the main app bundle.
   * If missing or on Expo Go, it fallbacks gracefully to the default system sound.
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

    // Setup notification response listener (for chaining)
    this.setupNotificationListeners();
  }

  /**
   * Sets up listeners so that when a notification is received or tapped,
   * we reschedule the next batch of reminders.
   */
  static setupNotificationListeners() {
    if (this.listenerSetup || !Notifications) return;
    this.listenerSetup = true;

    // When a notification is received while app is in foreground
    Notifications.addNotificationReceivedListener(() => {
      console.log('[NotificationManager] Notification received in foreground — rescheduling.');
      this.scheduleNextReminder();
    });

    // When user taps on a notification
    Notifications.addNotificationResponseReceivedListener(() => {
      console.log('[NotificationManager] User tapped notification — rescheduling.');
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
   * Schedules multiple context-aware hydration notifications
   * for the upcoming hours. This ensures reminders keep coming
   * even if the user never opens the app again that day.
   */
  static async scheduleNextReminder() {
    try {
      if (!Notifications) {
        console.log('[NotificationManager] Simulated notification scheduling (disabled in Expo Go to avoid SDK 53 push token crash).');
        return;
      }

      // 1. Cancel any existing queued notifications to avoid duplicate spamming
      await Notifications.cancelAllScheduledNotificationsAsync();

      // 2. Fetch current app state
      const state = useAppStore.getState();
      
      // If notifications are disabled, Focus Mode is enabled, or user is not onboarded, suspend reminders
      if (!state.notificationsEnabled || state.focusModeEnabled || !state.isOnboarded) {
        console.log('[NotificationManager] Reminders suspended (notifications disabled, Focus Mode active, or Onboarding incomplete).');
        // Make sure to clear any existing notifications if disabled
        if (!state.notificationsEnabled) {
          await Notifications.cancelAllScheduledNotificationsAsync();
        }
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

      // Don't schedule if it's past bedtime
      if (currentHour >= sleepHour) {
        console.log('[NotificationManager] Past bedtime — no reminders scheduled.');
        return;
      }

      // Schedule up to 8 reminders at regular intervals
      const lastLog = todayLogs.length > 0 ? todayLogs[todayLogs.length - 1].timestamp : null;
      const baseInterval = 60; // minutes between reminders (1 hour)
      const maxReminders = Math.min(8, sleepHour - currentHour); // cap by hours until bed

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
          // Subsequent reminders at regular intervals
          delayMinutes = (i === 0 ? 0 : baseInterval * i);
          if (i > 0 && lastLog) {
            const minutesSinceLast = (now.getTime() - lastLog) / 60000;
            delayMinutes = Math.max(baseInterval * (i + 1) - minutesSinceLast, baseInterval * i);
          }
        }

        const delaySeconds = Math.round(delayMinutes * 60);

        // Don't schedule if it would be past bedtime
        const scheduledTime = new Date(now.getTime() + delaySeconds * 1000);
        if (scheduledTime.getHours() >= sleepHour && sleepHour > currentHour) {
          break;
        }

        // Don't schedule more than 12 hours ahead
        if (delaySeconds > 12 * 60 * 60) break;

        const message = messages[i % messages.length];

        try {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: i === 0 ? 'Yudum Vakti! 💧' : `Su İçme Hatırlatması 💧`,
              body: message,
              sound: true,
              priority: Notifications.AndroidNotificationPriority.MAX,
              vibrate: [0, 250, 250, 250],
              data: { type: 'reminder', index: i },
            },
            trigger: {
              type: 'timeInterval',
              seconds: Math.max(delaySeconds, 60), // minimum 60 seconds
              channelId: this.CHANNEL_ID,
            } as any,
          });
          scheduledCount++;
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

