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

export interface WeekendReminderSchedule {
  enabled: boolean;
  wakeUpTime: string;
  bedTime: string;
  notificationFrequency: 'low' | 'normal' | 'high' | 'custom';
  customNotificationInterval: number;
}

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
  weekendReminderSchedule?: WeekendReminderSchedule | null;
  reminderSnoozedUntil?: number | null;
}
export interface PlannedReminder { identifier: string; date: Date; logicalDate: string; message: string }

export function reminderTimeMinutes(value: string): number | null {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}
export function reminderScheduleForDate(state: ReminderState, anchor: Date) {
  const weekend = state.weekendReminderSchedule;
  const day = anchor.getDay();
  if (weekend?.enabled && (day === 0 || day === 6) && isValidWeekendSchedule(weekend)) {
    return { ...state, userProfile: { wakeUpTime: weekend.wakeUpTime, bedTime: weekend.bedTime },
      notificationFrequency: weekend.notificationFrequency, customNotificationInterval: weekend.customNotificationInterval };
  }
  return state;
}

export function isValidWeekendSchedule(schedule: WeekendReminderSchedule): boolean {
  return reminderTimeMinutes(schedule.wakeUpTime) !== null && reminderTimeMinutes(schedule.bedTime) !== null
    && schedule.wakeUpTime !== schedule.bedTime
    && ['low', 'normal', 'high', 'custom'].includes(schedule.notificationFrequency)
    && Number.isFinite(schedule.customNotificationInterval)
    && schedule.customNotificationInterval >= 0.25 && schedule.customNotificationInterval <= 24;
}

export function reminderIntervalMinutes(state: ReminderState, anchor?: Date): number {
  if (anchor) state = reminderScheduleForDate(state, anchor);
  if (state.notificationFrequency === 'high') return 30;
  if (state.notificationFrequency === 'low') return 120;
  if (state.notificationFrequency !== 'custom') return 60;
  const hours = state.customNotificationInterval;
  return Number.isFinite(hours) && hours > 0 ? Math.min(1440, Math.max(15, Math.round(hours * 60))) : 90;
}

/** Shared local clock grid for notifications and the dashboard's water plan. */
export function reminderTimesForDay(state: ReminderState, anchor: Date): Date[] {
  if (!Number.isFinite(anchor.getTime())) return [];
  state = reminderScheduleForDate(state, anchor);
  const wake = reminderTimeMinutes(state.userProfile.wakeUpTime);
  const bed = reminderTimeMinutes(state.userProfile.bedTime);
  if (wake === null || bed === null || wake === bed) return [];
  // Stop one hour before bedtime; the dashboard uses this exact grid too.
  const end = (bed < wake ? bed + 1440 : bed) - 60;
  const interval = reminderIntervalMinutes(state);
  const dates: Date[] = [];
  for (let minute = wake; minute < end; minute += interval) {
    const date = new Date(anchor);
    date.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
    // Skip missing clock times during spring-forward.
    if (date.getHours() !== Math.floor(minute / 60) % 24 || date.getMinutes() !== minute % 60) continue;
    dates.push(date);
  }
  return dates;
}

/** Valid quiet-hours window, including a preceding day's overnight schedule. */
export function isWithinReminderWindow(state: ReminderState, date: Date): boolean {
  for (const offset of [-1, 0]) {
    const anchor = new Date(date); anchor.setDate(date.getDate() + offset);
    const schedule = reminderScheduleForDate(state, anchor);
    const wake = reminderTimeMinutes(schedule.userProfile.wakeUpTime);
    const bed = reminderTimeMinutes(schedule.userProfile.bedTime);
    if (wake === null || bed === null || wake === bed) continue;
    const endMinutes = (bed < wake ? bed + 1440 : bed) - 60;
    if (endMinutes <= wake) continue;
    const start = new Date(anchor); start.setHours(Math.floor(wake / 60), wake % 60, 0, 0);
    const end = new Date(anchor); end.setHours(Math.floor(endMinutes / 60), endMinutes % 60, 0, 0);
    if (date >= start && date < end) return true;
  }
  return false;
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
  const today = getLogicalDate(now);
  const completed = goalMetToday(state, now);
  const dates = new Map<number, { date: Date; index: number }>();
  for (let dayOffset = -1; dayOffset < 7; dayOffset++) {
    const anchor = new Date(now);
    anchor.setDate(now.getDate() + dayOffset);
    for (const [index, date] of reminderTimesForDay(state, anchor).entries()) {
      if (date.getTime() <= now.getTime() + 1000) continue;
      if (state.reminderSnoozedUntil && date.getTime() < state.reminderSnoozedUntil) continue;
      if (completed && getLogicalDate(date) === today) continue;
      dates.set(date.getTime(), { date, index }); // Deduplicate overlapping/DST slots.
    }
  }
  return [...dates.values()].sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, limit).map(({ date, index }) => ({
    identifier: `${REMINDER_PREFIX}${date.getTime()}`,
    date, logicalDate: getLogicalDate(date),
    // Rotate all six messages by the scheduled slot, not a random draw or
    // current intake. Anchoring to wake time keeps retained alarms stable.
    message: REMINDER_MESSAGES[index % REMINDER_MESSAGES.length],
  }));
}
