import { getLogicalDate } from '../logical-date';

export const REMINDER_PREFIX = 'hydra-reminder-';
export const MAX_PENDING_REMINDERS = 64;
export const REMINDER_TITLE = 'Bir su molası 💧';
export const REMINDER_MESSAGES = [
  'Küçük bir mola, birkaç yudum su. 💧',
  'Günün koşturmacasında suyunuzu unutmayın.',
  'Bir nefes alın, suyunuzdan bir yudum alın.',
  'Suyunuz yanınızda mı? Küçük bir mola iyi gelebilir.',
  'Kendinize bir su molası ayırın. 💙',
  'Su içtiyseniz kaydetmeyi de unutmayın.',
] as const;

export interface ReminderState {
  hasHydrated: boolean;
  isOnboarded: boolean;
  notificationsEnabled: boolean;
  focusModeEnabled: boolean;
  notificationFrequency: string;
  customNotificationInterval: number;
  consumed: number;
  dailyGoal: number;
  lastResetDate: string;
  userProfile: { wakeUpTime: string; bedTime: string };
}
export interface PlannedReminder { identifier: string; date: Date; logicalDate: string; message: string }

export function reminderTimeMinutes(value: string): number | null {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}
export function reminderIntervalMinutes(state: ReminderState): number {
  if (state.notificationFrequency === 'high') return 30;
  if (state.notificationFrequency === 'low') return 120;
  if (state.notificationFrequency !== 'custom') return 60;
  const hours = state.customNotificationInterval;
  return Number.isFinite(hours) && hours > 0 ? Math.min(1440, Math.max(15, Math.round(hours * 60))) : 90;
}
export function remindersEnabled(state: ReminderState): boolean {
  return Number.isFinite(state.dailyGoal) && state.dailyGoal >= 0 && state.hasHydrated && state.isOnboarded && state.notificationsEnabled && !state.focusModeEnabled;
}
export function goalMetToday(state: ReminderState, now = new Date()): boolean {
  return state.lastResetDate === getLogicalDate(now) && Number.isFinite(state.dailyGoal) &&
    state.dailyGoal > 0 && Number.isFinite(state.consumed) && state.consumed >= state.dailyGoal;
}
export function ownsReminder(request: { identifier: string; content: { data?: Record<string, unknown> } }): boolean {
  return request.identifier.startsWith(REMINDER_PREFIX) || request.identifier.startsWith('hydra-daily-') ||
    request.content.data?.type === 'reminder'; // Also migrate older, randomly identified reminders.
}

/**
 * Date-bound, neutral reminders: no frozen progress/medical claims in OS payloads.
 * The queue is renewed on app use, intake/target/preferences changes and day rollover.
 * It deliberately expires after at most 7 days / 64 requests rather than repeating
 * stale state forever. At very high frequencies the native queue covers fewer days.
 */
export function createReminderPlan(state: ReminderState, now = new Date(), capacity = MAX_PENDING_REMINDERS): PlannedReminder[] {
  if (!remindersEnabled(state) || !Number.isFinite(now.getTime()) || !Number.isFinite(capacity)) return [];
  const limit = Math.max(0, Math.min(MAX_PENDING_REMINDERS, Math.floor(capacity)));
  if (limit === 0) return [];
  const wake = reminderTimeMinutes(state.userProfile.wakeUpTime);
  const bed = reminderTimeMinutes(state.userProfile.bedTime);
  if (wake === null || bed === null || wake === bed) return [];
  const end = (bed < wake ? bed + 1440 : bed) - 120;
  if (end <= wake) return []; // Never extend a short wake window past bedtime.
  const interval = reminderIntervalMinutes(state);
  const today = getLogicalDate(now);
  const completed = goalMetToday(state, now);
  const dates = new Map<number, Date>();
  for (let dayOffset = -1; dayOffset < 7; dayOffset++) {
    for (let minute = wake; minute < end; minute += interval) {
      const date = new Date(now);
      date.setDate(now.getDate() + dayOffset);
      date.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
      // Spring-forward may normalize a missing hour into the quiet/sleep window.
      if (date.getHours() !== Math.floor(minute / 60) % 24 || date.getMinutes() !== minute % 60) continue;
      if (date.getTime() <= now.getTime() + 1000) continue;
      if (completed && getLogicalDate(date) === today) continue;
      dates.set(date.getTime(), date); // Deduplicate DST's nonexistent local hours.
    }
  }
  return [...dates.values()].sort((a, b) => a.getTime() - b.getTime()).slice(0, limit).map((date) => ({
    identifier: `${REMINDER_PREFIX}${date.getTime()}`,
    date, logicalDate: getLogicalDate(date),
    // Rotate all six messages by the scheduled slot, not a random draw or
    // current intake. Anchoring to wake time keeps retained alarms stable.
    message: REMINDER_MESSAGES[Math.floor(((date.getHours() * 60 + date.getMinutes() - wake + 1440) % 1440) / interval) % REMINDER_MESSAGES.length],
  }));
}
