import { createReminderPlan, goalMetToday, reminderIntervalMinutes, reminderTimeMinutes, REMINDER_MESSAGES, type ReminderState } from '../src/core/notifications/reminder-plan';
import { getLogicalDate } from '../src/core/logical-date';

const now = new Date(2026, 9, 14, 10, 15);
const state: ReminderState = {
  hasHydrated: true, isOnboarded: true, notificationsEnabled: true, focusModeEnabled: false,
  notificationFrequency: 'normal', customNotificationInterval: 1.5,
  consumed: 0, dailyGoal: 2700, lastResetDate: getLogicalDate(now),
  userProfile: { wakeUpTime: '07:00', bedTime: '23:00' },
};
test.each(['high', 'normal', 'low', 'custom'])('cycles through all six warm messages with %s frequency without changing reminder times', notificationFrequency => {
  const input = { ...state, notificationFrequency };
  const plan = createReminderPlan(input, new Date(2026, 9, 14, 6, 0));
  const today = plan.filter(item => item.logicalDate === '2026-10-14');
  expect(today.slice(0, 6).map(item => item.message)).toEqual(REMINDER_MESSAGES);
  expect(today[0].date.getHours()).toBe(7);
  expect(today[1].date.getTime() - today[0].date.getTime()).toBe(reminderIntervalMinutes(input) * 60000);
});
it('uses neutral copy at zero, halfway and near the target; never invents progress', () => {
  for (const consumed of [0, 1350, 2650]) {
    const plan = createReminderPlan({ ...state, consumed }, now);
    expect(plan.length).toBeGreaterThan(0);
    expect(plan.every((item) => REMINDER_MESSAGES.includes(item.message as typeof REMINDER_MESSAGES[number]))).toBe(true);
    expect(plan.some((item) => /az kaldı|bir bardak daha|ihtiyacı var/.test(item.message))).toBe(false);
    expect(plan[0].date.getHours()).toBe(11);
  }
});
it('stops only the completed logical day and resumes tomorrow even with the app closed', () => {
  const plan = createReminderPlan({ ...state, consumed: 2700 }, now);
  expect(plan.every((item) => item.logicalDate !== getLogicalDate(now))).toBe(true);
  expect(plan[0].logicalDate).toBe('2026-10-15');
  expect(plan[0].date.getHours()).toBe(7);
});
it('resumes today after deleting a drink or increasing the target', () => {
  expect(createReminderPlan({ ...state, consumed: 2699 }, now)[0].logicalDate).toBe('2026-10-14');
  expect(createReminderPlan({ ...state, consumed: 2700, dailyGoal: 3000 }, now)[0].logicalDate).toBe('2026-10-14');
});
it('does not carry yesterday’s completion over to today', () => {
  expect(createReminderPlan({ ...state, consumed: 2700, lastResetDate: '2026-10-13' }, now)[0].logicalDate).toBe('2026-10-14');
});
test.each(['hasHydrated', 'isOnboarded', 'notificationsEnabled'] as const)('does not schedule before %s', (key) => {
  expect(createReminderPlan({ ...state, [key]: false }, now)).toEqual([]);
});
it('suspends reminders in focus mode', () => {
  expect(createReminderPlan({ ...state, focusModeEnabled: true }, now)).toEqual([]);
});
test.each(['24:00', '12:60', 'nope', '', '7:00', '-1:00'])('rejects invalid time %s', (time) => {
  expect(reminderTimeMinutes(time)).toBeNull();
  expect(createReminderPlan({ ...state, userProfile: { ...state.userProfile, wakeUpTime: time } }, now)).toEqual([]);
});
test.each([NaN, Infinity, 0, -1])('has a finite safe custom interval for %s', (hours) => {
  expect(reminderIntervalMinutes({ ...state, notificationFrequency: 'custom', customNotificationInterval: hours })).toBe(90);
});
it('respects the pending budget, even with a fifteen-minute interval', () => {
  const custom = { ...state, notificationFrequency: 'custom', customNotificationInterval: 0.01 };
  expect(reminderIntervalMinutes(custom)).toBe(15);
  expect(createReminderPlan(custom, now)).toHaveLength(64);
  expect(createReminderPlan(custom, now, 3)).toHaveLength(3);
  expect(createReminderPlan(custom, now, -1)).toEqual([]);
  expect(createReminderPlan(custom, now, Infinity)).toEqual([]);
});
test.each([['07:00', '07:00'], ['07:00', '07:30']])('does not force reminders outside short/empty windows %s–%s', (wakeUpTime, bedTime) => {
  expect(createReminderPlan({ ...state, userProfile: { wakeUpTime, bedTime } }, now)).toEqual([]);
});
it('honors minute precision and the one-hour pre-sleep quiet period', () => {
  const plan = createReminderPlan({ ...state, userProfile: { wakeUpTime: '07:45', bedTime: '23:15' } }, now);
  expect(plan[0].date.getMinutes()).toBe(45);
  expect(plan.every((item) => item.date.getHours() < 22)).toBe(true);
});
it('handles an overnight wake window and the 04:00 hydration-day boundary', () => {
  const time = new Date(2026, 9, 15, 2, 15);
  const overnight = { ...state, consumed: 2700, userProfile: { wakeUpTime: '22:00', bedTime: '08:00' } };
  expect(getLogicalDate(time)).toBe('2026-10-14');
  expect(goalMetToday(overnight, time)).toBe(true);
  const plan = createReminderPlan(overnight, time);
  expect(plan[0].date.getHours()).toBe(4);
  expect(plan[0].logicalDate).toBe('2026-10-15');
  expect(plan.every((item) => item.date.getHours() >= 22 || item.date.getHours() < 7)).toBe(true);
});
it('does not mutate a supplied clock value and gives each reminder a unique date/id', () => {
  const before = now.getTime(); const plan = createReminderPlan(state, now);
  expect(now.getTime()).toBe(before);
  expect(new Set(plan.map((item) => item.identifier)).size).toBe(plan.length);
  expect(plan.every((item) => item.date.getTime() > before)).toBe(true);
});
test.each([0, NaN, Infinity, -1])('does not treat invalid target %s as completed', (dailyGoal) => {
  expect(goalMetToday({ ...state, consumed: 2700, dailyGoal }, now)).toBe(false);
});
it('keeps the same copy for retained identifiers as the queue moves forward', () => {
  const before = new Map(createReminderPlan(state, now).map((item) => [item.identifier, item.message]));
  const later = createReminderPlan(state, new Date(2026, 9, 14, 11, 15));
  for (const item of later) if (before.has(item.identifier)) expect(item.message).toBe(before.get(item.identifier));
});
it('keeps actual local reminder times out of the quiet window on clock-change dates', () => {
  const spring = new Date(2026, 2, 8, 0, 10);
  const plan = createReminderPlan({ ...state, lastResetDate: getLogicalDate(spring), userProfile: { wakeUpTime: '01:00', bedTime: '05:00' } }, spring);
  expect(plan.length).toBeGreaterThan(0);
  expect(plan.every((item) => item.date.getHours() >= 1 && item.date.getHours() < 4)).toBe(true);
});

it('schedules neutral reminders in tracking-only mode without a false completion', () => {
  const plan = createReminderPlan({ ...state, dailyGoal: 0 }, now);
  expect(plan.length).toBeGreaterThan(0);
  expect(plan[0].logicalDate).toBe(getLogicalDate(now));
  expect(plan.every(item => REMINDER_MESSAGES.includes(item.message as typeof REMINDER_MESSAGES[number]))).toBe(true);
  expect(goalMetToday({ ...state, dailyGoal: 0 }, now)).toBe(false);
});
