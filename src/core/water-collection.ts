import { recordedWaterMl, type WaterRecord } from './water-plan';
import { isWaterAppearanceId, waterAppearances, type WaterAppearanceId } from '../design-system/theme/water-appearances';

export interface WaterCollection { version: 1; qualifiedWeeks: string[]; selected: WaterAppearanceId }
type CollectionDay = WaterRecord & { date: string; goal: number };
export const emptyWaterCollection = (): WaterCollection => ({ version: 1, qualifiedWeeks: [], selected: 'classic' });
const DAY = 86400000;
function dayNumber(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time / DAY : null;
}
export function collectionWeek(date: string): string {
  const day = dayNumber(date);
  if (day === null) return '';
  const monday = day - (new Date(day * DAY).getUTCDay() + 6) % 7;
  return new Date(monday * DAY).toISOString().slice(0, 10);
}
export function normalizeWaterCollection(value: unknown, today: string): WaterCollection {
  if (!value || typeof value !== 'object') return emptyWaterCollection();
  const saved = value as Partial<WaterCollection>;
  const latest = collectionWeek(today);
  const qualifiedWeeks = [...new Set((Array.isArray(saved.qualifiedWeeks) ? saved.qualifiedWeeks : [])
    .filter((date): date is string => typeof date === 'string' && collectionWeek(date) === date && !!date && date <= latest))].sort();
  const selected = isWaterAppearanceId(saved.selected) && waterAppearances[saved.selected].weeks <= qualifiedWeeks.length
    ? saved.selected : 'classic';
  return { version: 1, qualifiedWeeks, selected };
}
/** Product milestones, not a hydration/safety assessment. One day counts once at 80%.
 * Calendar weeks are Monday–Sunday; 04:00 logical dates are supplied by the store. */
export function waterCollectionProgress(history: readonly CollectionDay[], today: CollectionDay) {
  const days = new Map<string, CollectionDay>();
  for (const record of history) if (dayNumber(record.date) !== null && record.date < today.date) days.set(record.date, record);
  if (dayNumber(today.date) !== null) days.set(today.date, today);
  const weeks = new Map<string, number>();
  for (const record of days.values()) {
    if (!Number.isFinite(record.goal) || record.goal <= 0 || recordedWaterMl(record) < record.goal * 0.8) continue;
    const week = collectionWeek(record.date);
    weeks.set(week, (weeks.get(week) ?? 0) + 1);
  }
  return { currentDays: weeks.get(collectionWeek(today.date)) ?? 0,
    qualifiedWeeks: [...weeks].filter(([, count]) => count >= 5).map(([week]) => week).sort() };
}
export function reconcileWaterCollection(saved: WaterCollection, history: readonly CollectionDay[], today: CollectionDay): WaterCollection {
  const normalized = normalizeWaterCollection(saved, today.date);
  const progress = waterCollectionProgress(history, today);
  return { ...normalized, qualifiedWeeks: [...new Set([...normalized.qualifiedWeeks, ...progress.qualifiedWeeks])].sort() };
}
