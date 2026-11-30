import { createReminderPlan, isWithinReminderWindow, reminderTimesForDay, type ReminderState } from '../src/core/notifications/reminder-plan';
import { createDailyWaterSchedule } from '../src/core/daily-water-schedule';
import { getLogicalDate } from '../src/core/logical-date';

const state: ReminderState = {
  hasHydrated: true, isOnboarded: true, notificationsEnabled: true, focusModeEnabled: false,
  notificationFrequency: 'normal', customNotificationInterval: 1, consumed: 0, dailyGoal: 2700,
  lastResetDate: '2026-10-30', userProfile: { wakeUpTime: '07:00', bedTime: '23:00' },
  weekendReminderSchedule: { enabled: true, wakeUpTime: '09:00', bedTime: '23:00',
    notificationFrequency: 'low', customNotificationInterval: 1 },
};
const hours = (date: Date, input = state) => reminderTimesForDay(input, date).map(time => time.getHours());

it('uses the usual schedule on Friday and Monday and the different one on Saturday/Sunday', () => {
  expect(hours(new Date(2026, 9, 30, 12))).toEqual(Array.from({ length: 15 }, (_, i) => i + 7));
  expect(hours(new Date(2026, 9, 31, 12))).toEqual([9, 11, 13, 15, 17, 19, 21]);
  expect(hours(new Date(2026, 10, 1, 12))).toEqual([9, 11, 13, 15, 17, 19, 21]);
  expect(hours(new Date(2026, 10, 2, 12))).toEqual(Array.from({ length: 15 }, (_, i) => i + 7));
});
it('returns to exactly the usual clock grid when weekend mode is disabled', () => {
  const disabled = { ...state, weekendReminderSchedule: { ...state.weekendReminderSchedule!, enabled: false } };
  expect(hours(new Date(2026, 9, 31, 12), disabled)).toEqual(hours(new Date(2026, 9, 30, 12)));
});
it('uses both schedules correctly in the bounded queue across a weekend', () => {
  const plan = createReminderPlan(state, new Date(2026, 9, 30, 6));
  expect(plan).toHaveLength(64);
  expect(plan.filter(slot => slot.logicalDate === '2026-10-31').map(slot => slot.date.getHours())).toEqual([9, 11, 13, 15, 17, 19, 21]);
  expect(plan.find(slot => slot.logicalDate === '2026-11-02')?.date.getHours()).toBe(7);
});
it('keeps the dashboard plan on the same weekend clock grid and caps catch-up portions', () => {
  const now = new Date(2026, 9, 31, 10);
  const input = { ...state, lastResetDate: getLogicalDate(now) };
  const plan = createDailyWaterSchedule(input, now);
  expect(plan.slots.map(slot => slot.label)).toEqual(['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00']);
  expect(plan.slots.filter(slot => !slot.isPast).every(slot => slot.amount <= 500)).toBe(true);
  expect(plan.slots.filter(slot => !slot.isPast).reduce((sum, slot) => sum + slot.amount, 0)).toBe(2700);
  expect(plan.unallocatedMl).toBe(0);
});
it('keeps an overnight Sunday window on Sunday settings after calendar midnight', () => {
  const input = { ...state, userProfile: { ...state.userProfile, wakeUpTime: '09:00' }, weekendReminderSchedule: { ...state.weekendReminderSchedule!, wakeUpTime: '22:00', bedTime: '08:00' } };
  const times = reminderTimesForDay(input, new Date(2026, 10, 1, 12));
  expect(times.map(date => [date.getDate(), date.getHours()])).toEqual([[1,22],[2,0],[2,2],[2,4],[2,6]]);
  expect(isWithinReminderWindow(input, new Date(2026, 10, 2, 1))).toBe(true);
  expect(isWithinReminderWindow(input, new Date(2026, 10, 2, 7))).toBe(false);
});
it('suppresses slots during snooze without changing the next day or quiet hours', () => {
  const now = new Date(2026, 9, 31, 10, 55);
  const until = new Date(2026, 9, 31, 11, 10).getTime();
  const input = { ...state, lastResetDate: getLogicalDate(now), reminderSnoozedUntil: until };
  expect(createReminderPlan(input, now)[0].date.getHours()).toBe(13);
  expect(createDailyWaterSchedule(input, now).slots.some(slot => slot.label === '11:00')).toBe(false);
  expect(isWithinReminderWindow(input, new Date(2026, 9, 31, 22, 5))).toBe(false);
});
