/** Local hydration day, shared by intake records and reminders (04:00 cutoff). */
export function getLogicalDate(date = new Date()): string {
  const day = new Date(date);
  if (day.getHours() < 4) day.setDate(day.getDate() - 1);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
}
