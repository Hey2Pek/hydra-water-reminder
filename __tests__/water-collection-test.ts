import { collectionWeek, emptyWaterCollection, normalizeWaterCollection, reconcileWaterCollection, waterCollectionProgress } from '../src/core/water-collection';
import { useAppStore, flushAppStore } from '../src/store/useAppStore';
jest.mock('../src/db/storage', () => {
  const values = new Map<string, string>();
  return { storageHealth: { flush: jest.fn(async () => {}) }, zustandStorage: {
    getItem: jest.fn(async (key: string) => values.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }),
    removeItem: jest.fn(async (key: string) => { values.delete(key); }),
  } };
});

const record = (date: string, consumed = 1600, goal = 2000) => ({ date, consumed, goal, baseGoal: goal,
  trackingMode: 'water' as const, logs: [], beverageLogs: [], exerciseLogs: [] });
const week = ['2026-10-19', '2026-10-20', '2026-10-22', '2026-10-24', '2026-10-25'].map(date => record(date));
const today = record('2026-10-30', 0);

it('counts 80% on five nonconsecutive days, not mere app visits or tiny logs', () => {
  expect(waterCollectionProgress(week, today).qualifiedWeeks).toEqual(['2026-10-19']);
  expect(waterCollectionProgress(week.map(day => ({ ...day, consumed: 200 })), today).qualifiedWeeks).toEqual([]);
  expect(waterCollectionProgress(week.map(day => ({ ...day, consumed: 1599 })), today).qualifiedWeeks).toEqual([]);
});
it('caps credit at one per date/week regardless of excess intake, entry count and exercise', () => {
  expect(waterCollectionProgress([...week, ...week], today).qualifiedWeeks).toEqual(['2026-10-19']);
  expect(waterCollectionProgress(week.map(day => ({ ...day, consumed: 9000 })), today).qualifiedWeeks).toHaveLength(1);
});
it('does not mix Monday–Sunday windows and handles year boundaries', () => {
  expect(collectionWeek('2027-01-01')).toBe('2026-12-28');
  expect(waterCollectionProgress([record('2026-10-25'), ...['26','27','28','29'].map(d => record('2026-10-'+d))], today).qualifiedWeeks).toEqual([]);
});
it('never rewards future dates, invalid dates, target-free tracking or old fluid totals', () => {
  expect(waterCollectionProgress(week.map(day => ({ ...day, goal: 0 })), today).qualifiedWeeks).toEqual([]);
  expect(waterCollectionProgress([...week, record('2026-02-30'), record('2027-01-01')], today).qualifiedWeeks).toEqual(['2026-10-19']);
  expect(waterCollectionProgress(week.map(day => ({ ...day, trackingMode: undefined, intakeVersion: 1, logs: [{ amount: 200 }] })), today).qualifiedWeeks).toEqual([]);
});
it('keeps awards permanently if a streak ends or qualifying records are later removed', () => {
  const earned = reconcileWaterCollection(emptyWaterCollection(), week, today);
  const selected = { ...earned, selected: 'ice' as const };
  expect(reconcileWaterCollection(selected, [], today)).toEqual(selected);
  expect(reconcileWaterCollection(earned, week, today).qualifiedWeeks).toHaveLength(1);
});
it('normalizes older installs and rejects locked/unknown appearances and corrupt week keys', () => {
  expect(normalizeWaterCollection(undefined, today.date)).toEqual(emptyWaterCollection());
  expect(normalizeWaterCollection({ selected: 'midnight', qualifiedWeeks: ['oops', '', '2026-10-20', '2099-01-05', '2026-10-19','2026-10-19'] }, today.date))
    .toEqual({ version: 1, selected: 'classic', qualifiedWeeks: ['2026-10-19'] });
});
it('derives current-week progress from the actual date rather than a stale previous-day total', () => {
  expect(waterCollectionProgress([], today).currentDays).toBe(0);
  expect(waterCollectionProgress([], { ...today, consumed: 1600 }).currentDays).toBe(1);
});
it('stores unlocks and selection durably, prevents locked selection, and clears only on explicit reset', async () => {
  jest.useFakeTimers(); jest.setSystemTime(new Date(2026, 9, 30, 13));
  await useAppStore.persist.rehydrate(); useAppStore.getState().resetAll();
  useAppStore.setState({ hasHydrated: true, isOnboarded: true, history: week });
  useAppStore.getState().selectWaterAppearance('midnight');
  expect(useAppStore.getState().waterCollection.selected).toBe('classic');
  useAppStore.getState().selectWaterAppearance('ice'); await flushAppStore();
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().waterCollection).toMatchObject({ selected: 'ice', qualifiedWeeks: ['2026-10-19'] });
  useAppStore.setState({ hasHydrated: true, history: [] }); useAppStore.getState().reconcileWaterCollection();
  expect(useAppStore.getState().waterCollection.selected).toBe('ice');
  useAppStore.getState().resetWaterData(); expect(useAppStore.getState().waterCollection).toEqual(emptyWaterCollection());
  jest.useRealTimers();
});
