import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { WaterCollection } from '../src/components/water-collection';
import { WaterCollectionBridge } from '../src/components/water-collection-bridge';
import { flushAppStore, useAppStore } from '../src/store/useAppStore';
import { storageHealth } from '../src/db/storage';

jest.mock('../src/db/storage', () => {
  const values = new Map<string, string>();
  return { storageHealth: { flush: jest.fn(async () => {}) }, zustandStorage: {
    getItem: jest.fn(async (key: string) => values.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }),
    removeItem: jest.fn(async (key: string) => { values.delete(key); }),
  } };
});
jest.mock('../src/i18n', () => ({ useTranslation: () => ({ t: (text: string, params?: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => String(params?.[key] ?? '')) }) }));
jest.mock('phosphor-react-native', () => {
  const View = jest.requireActual('react-native').View;
  return { CheckCircle: View, Drop: View, LockSimple: View };
});
beforeEach(async () => {
  jest.useFakeTimers(); jest.setSystemTime(new Date(2026, 9, 30, 13));
  jest.clearAllMocks(); await useAppStore.persist.rehydrate(); useAppStore.getState().resetAll();
  useAppStore.setState({ hasHydrated: true, isOnboarded: true });
});
const mounted: renderer.ReactTestRenderer[] = [];
afterEach(() => { act(() => { mounted.splice(0).forEach(tree => tree.unmount()); }); jest.useRealTimers(); });
function mount() {
  let tree!: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<><WaterCollectionBridge /><WaterCollection /></>); });
  mounted.push(tree);
  const tile = (id: string) => tree.root.findAll(n => n.props?.testID === `appearance-${id}` && typeof n.props?.onPress === 'function')[0];
  return { tree, tile };
}
it('offers four appearance previews and keeps unearned appearances disabled', () => {
  const { tile } = mount();
  expect(tile('classic').props.accessibilityState.selected).toBe(true);
  expect(tile('ice').props.disabled).toBe(true);
  expect(tile('midnight').props.disabled).toBe(true);
});
it('awards qualifying history once and lets users select a persistent appearance', async () => {
  const { tile } = mount();
  act(() => { useAppStore.setState({ history: ['19','20','22','24','25'].map(day => ({
    date: '2026-10-'+day, goal: 2000, baseGoal: 2000, consumed: 1600,
    logs: [], beverageLogs: [], exerciseLogs: [], trackingMode: 'water',
  })) }); });
  expect(tile('ice').props.disabled).toBe(false);
  await act(async () => { tile('ice').props.onPress(); }); await flushAppStore();
  expect(tile('ice').props.accessibilityState.selected).toBe(true);
  act(() => { useAppStore.setState({ currentStreak: 0, history: [] }); });
  expect(tile('ice').props.disabled).toBe(false);
});
it('shows a recoverable save error without losing the selection or touching water', async () => {
  const { tree, tile } = mount();
  jest.mocked(storageHealth.flush).mockRejectedValueOnce(Error('Disk full'));
  await act(async () => { tile('classic').props.onPress(); });
  expect(JSON.stringify(tree.toJSON())).toContain('Görünüm kaydedilemedi');
  const retry = tree.root.findAll(n => n.props?.accessibilityRole === 'button' && !n.props?.testID && typeof n.props?.onPress === 'function')[0];
  await act(async () => { retry.props.onPress(); });
  expect(JSON.stringify(tree.toJSON())).not.toContain('Görünüm kaydedilemedi');
  expect(useAppStore.getState().consumed).toBe(0);
});
