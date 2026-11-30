/** Calendar dates are parsed at local noon, never as UTC midnight. */
export function localHistoryDate(date: string): Date {
  return new Date(`${date}T12:00:00`);
}

export function trackingStartDate(
  history: readonly { date: string }[], currentDate: string, startedAt?: string | null,
): string {
  return [currentDate, startedAt, ...history.map(record => record.date)]
    .filter((date): date is string => !!date && /^\d{4}-\d{2}-\d{2}$/.test(date))
    .sort()[0] ?? currentDate;
}

export function earliestWeekOffset(today: string, firstDate: string): number {
  const mondayNumber = (value: string) => {
    const date = localHistoryDate(value);
    const distance = (date.getDay() + 6) % 7;
    // UTC is used only for calendar arithmetic so DST cannot shift the week.
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() - distance);
  };
  return Math.min(0, Math.round((mondayNumber(firstDate) - mondayNumber(today)) / 604800000));
}

/** Full height means this day's goal, not the week's largest logged amount. */
export function goalBarHeight(consumed: number, goal: number, maxHeight: number): number {
  if (!Number.isFinite(consumed) || !Number.isFinite(goal) || consumed <= 0 || goal <= 0) return 0;
  return Math.min(consumed / goal, 1) * maxHeight;
}
