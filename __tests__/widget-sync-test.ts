import { Platform } from 'react-native';
import NativeWidgets from '../modules/hydra-widgets';
import { flushAppStore, useAppStore } from '../src/store/useAppStore';
import { storageHealth } from '../src/db/storage';
import { getLogicalDate } from '../src/core/logical-date';
import { syncWaterWidgets } from '../src/core/widgets/widget-sync';

jest.mock('../modules/hydra-widgets', () => ({ __esModule: true, default: {
  supportsNativeActions: true, getPendingEntries: jest.fn(), publish: jest.fn(async () => {}),
} }));
jest.mock('../src/i18n', () => ({ getLanguage: () => 'en' }));
jest.mock('../src/db/storage', () => {
  const values = new Map<string, string>();
  return { storageHealth: { flush: jest.fn(async () => {}) }, zustandStorage: {
    getItem: jest.fn(async (key: string) => values.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }),
    removeItem: jest.fn(async (key: string) => { values.delete(key); }),
  } };
});
const native = jest.mocked(NativeWidgets!);
const makeEntry = (overrides = {}) => ({ id: 'widget-test-entry', epoch: useAppStore.getState().waterDataEpoch,
  amount: 330, timestamp: Date.now(), goal: 2000, source: 'widget', ...overrides });

beforeEach(async () => {
  jest.useFakeTimers(); jest.setSystemTime(new Date(2026, 9, 30, 13));
  jest.clearAllMocks(); jest.replaceProperty(Platform, 'OS', 'ios');
  await useAppStore.persist.rehydrate(); useAppStore.getState().resetAll(); useAppStore.getState().setOnboarded(true);
  native.getPendingEntries.mockImplementation(async () => JSON.stringify({ epoch: useAppStore.getState().waterDataEpoch, entries: [] }));
});
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });

it('publishes the selected display unit without converting canonical amounts in the journal', async () => {
  useAppStore.getState().setUnitPreferences({ water: 'us-fl-oz' });
  useAppStore.getState().addWater(250); await syncWaterWidgets();
  const snapshot = JSON.parse(native.publish.mock.calls.at(-1)![0]);
  expect(snapshot).toMatchObject({ consumed: 250, waterUnit: 'us-fl-oz' });
  expect(snapshot.cups[0].amount).toBe(100); expect(snapshot).not.toHaveProperty('regionalSettings');
});

it('imports a widget tap once, durably commits it, and only then acknowledges it', async () => {
  const entry = makeEntry(); native.getPendingEntries.mockResolvedValue(JSON.stringify({ epoch: entry.epoch, entries: [entry] }));
  await syncWaterWidgets(); await syncWaterWidgets();
  expect(useAppStore.getState().consumed).toBe(330);
  expect(useAppStore.getState().todayLogs).toHaveLength(1);
  expect(native.publish).toHaveBeenLastCalledWith(expect.any(String), [entry.id]);
  expect(jest.mocked(storageHealth.flush).mock.invocationCallOrder[0]).toBeLessThan(native.publish.mock.invocationCallOrder[0]);
  expect(JSON.parse(native.publish.mock.calls[0][0])).toMatchObject({ consumed: 330, language: 'en', epoch: entry.epoch });
});
it('does not acknowledge an app-storage failure and does not double credit after retry', async () => {
  const entry = makeEntry(); native.getPendingEntries.mockResolvedValue(JSON.stringify({ epoch: entry.epoch, entries: [entry] }));
  jest.mocked(storageHealth.flush).mockRejectedValueOnce(Error('Disk full'));
  await expect(syncWaterWidgets()).rejects.toThrow('Disk full');
  expect(native.publish).not.toHaveBeenCalled();
  await syncWaterWidgets();
  expect(useAppStore.getState().consumed).toBe(330); expect(useAppStore.getState().todayLogs).toHaveLength(1);
});
it('puts queued past-day water into its actual history day, including before 04:00', async () => {
  const entry = makeEntry({ timestamp: new Date(2026, 9, 30, 2).getTime(), amount: 500 });
  native.getPendingEntries.mockResolvedValue(JSON.stringify({ epoch: entry.epoch, entries: [entry] }));
  await syncWaterWidgets();
  expect(useAppStore.getState().consumed).toBe(0);
  expect(useAppStore.getState().history.find(day => day.date === '2026-10-29')).toMatchObject({ consumed: 500, goal: 2000 });
});
it('ignores old-epoch entries after a reset and publishes the new empty namespace', async () => {
  const entry = makeEntry(); useAppStore.getState().resetWaterData();
  native.getPendingEntries.mockResolvedValue(JSON.stringify({ epoch: entry.epoch, entries: [entry] }));
  await syncWaterWidgets();
  expect(useAppStore.getState().consumed).toBe(0);
  expect(JSON.parse(native.publish.mock.calls[0][0]).epoch).not.toBe(entry.epoch);
  expect(native.publish.mock.calls[0][1]).toEqual([]);
});
it('does not replay an acknowledged external log after the user deletes it', async () => {
  const entry = makeEntry(); native.getPendingEntries.mockResolvedValue(JSON.stringify({ epoch: entry.epoch, entries: [entry] }));
  await syncWaterWidgets(); useAppStore.getState().removeWater(entry.id); await flushAppStore(); await syncWaterWidgets();
  expect(useAppStore.getState().consumed).toBe(0);
});
it('rejects a corrupted journal instead of clearing it or replacing it with defaults', async () => {
  native.getPendingEntries.mockResolvedValue('{invalid json');
  await expect(syncWaterWidgets()).rejects.toThrow(); expect(native.publish).not.toHaveBeenCalled();
  native.getPendingEntries.mockResolvedValue(JSON.stringify({ entries: [makeEntry({ amount: 0 })] }));
  await expect(syncWaterWidgets()).rejects.toThrow('Invalid widget water entry.'); expect(native.publish).not.toHaveBeenCalled();
});
it('imports a persisted snooze for the same data namespace', async () => {
  const until = Date.now() + 15 * 60000;
  native.getPendingEntries.mockResolvedValue(JSON.stringify({ epoch: useAppStore.getState().waterDataEpoch, snoozedUntil: until, entries: [] }));
  await syncWaterWidgets(); expect(useAppStore.getState().reminderSnoozedUntil).toBe(until);
  expect(getLogicalDate()).toBe('2026-10-30');
});
it('accepts the existing manual-goal ceiling plus an accepted exercise increment', async () => {
  const entry = makeEntry({ goal: 10200, amount: 250 });
  native.getPendingEntries.mockResolvedValue(JSON.stringify({ epoch: entry.epoch, entries: [entry] }));
  await syncWaterWidgets(); expect(useAppStore.getState().consumed).toBe(250);
});
it('shares only the selected cosmetic tokens with widgets, not the collection ledger', async () => {
  useAppStore.setState({ waterCollection: { version: 1, selected: 'ice', qualifiedWeeks: ['2026-10-19'] } });
  await syncWaterWidgets();
  const snapshot = JSON.parse(native.publish.mock.calls[0][0]);
  expect(snapshot.appearance).toMatchObject({ primary: '#2379B8', filledDrop: true });
  expect(snapshot).not.toHaveProperty('waterCollection'); expect(snapshot).not.toHaveProperty('qualifiedWeeks');
});
