import { getLogicalDate } from './logical-date';
import { reminderIntervalMinutes, reminderTimesForDay, type ReminderState } from './notifications/reminder-plan';

export interface WaterPlanSlot {
  timestamp: number;
  label: string;
  amount: number;
  isPast: boolean;
  isNext: boolean;
}
export interface DailyWaterSchedule {
  slots: WaterPlanSlot[];
  remainingMl: number;
  unallocatedMl: number;
}

// A UI anti-catch-up guard, NOT a clinically established safe drinking rate.
// Long gaps between reminders must not turn into litre-sized single servings.
const MAX_PLAN_PORTION_ML = 500;
const MAX_PLAN_ML_PER_HOUR = 500;

export function createDailyWaterSchedule(state: ReminderState, now = new Date()): DailyWaterSchedule {
  const empty = { slots: [], remainingMl: 0, unallocatedMl: 0 };
  if (!Number.isFinite(now.getTime()) || !Number.isFinite(state.dailyGoal) || state.dailyGoal <= 0) return empty;
  const goal = Math.round(state.dailyGoal);
  const consumed = state.lastResetDate === getLogicalDate(now) && Number.isFinite(state.consumed)
    ? Math.max(0, state.consumed) : 0;
  const remainingMl = Math.max(0, Math.round(goal - consumed));
  const logicalDay = getLogicalDate(now);
  const baseDate = new Date(`${logicalDay}T12:00:00`);
  const dates = new Map<number, { date: Date; cap: number }>();
  // Include overnight windows without comparing wall-clock hours as if they
  // belonged to one calendar date. Match the store's 04:00 logical-day cutoff.
  for (const offset of [-1, 0, 1]) {
    const anchor = new Date(baseDate);
    anchor.setDate(baseDate.getDate() + offset);
    const cap = Math.min(MAX_PLAN_PORTION_ML,
      Math.floor(MAX_PLAN_ML_PER_HOUR * reminderIntervalMinutes(state, anchor) / 60));
    for (const date of reminderTimesForDay(state, anchor)) {
      if (date >= now && state.reminderSnoozedUntil && date.getTime() < state.reminderSnoozedUntil) continue;
      if (getLogicalDate(date) === logicalDay) dates.set(date.getTime(), { date, cap });
    }
  }
  const times = [...dates.values()].sort((a, b) => a.date.getTime() - b.date.getTime());
  const isPast = (date: Date) => date.getTime() < now.getTime();
  const future = times.filter(slot => !isPast(slot.date));
  const futureCapacity = future.reduce((sum, slot) => sum + slot.cap, 0);
  const totalCapacity = times.reduce((sum, slot) => sum + slot.cap, 0);
  const budget = Math.min(remainingMl, futureCapacity);
  let futureIndex = 0;
  let pastCapacity = 0;
  let usedFutureCapacity = 0;
  const slots = times.map(({ date, cap }) => {
    const past = isPast(date);
    // Past rows show the original plan, not a claim that water was consumed.
    const pastBudget = Math.min(goal, totalCapacity);
    const amount = past
      ? Math.round(pastBudget * (pastCapacity + cap) / totalCapacity) - Math.round(pastBudget * pastCapacity / totalCapacity)
      : Math.round(budget * (usedFutureCapacity + cap) / futureCapacity) - Math.round(budget * usedFutureCapacity / futureCapacity);
    pastCapacity += cap;
    if (!past) usedFutureCapacity += cap;
    const isNext = !past && futureIndex === 0;
    if (!past) futureIndex++;
    return {
      timestamp: date.getTime(),
      label: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
      amount, isPast: past, isNext,
    };
  });
  return { slots, remainingMl, unallocatedMl: Math.max(0, remainingMl - budget) };
}
