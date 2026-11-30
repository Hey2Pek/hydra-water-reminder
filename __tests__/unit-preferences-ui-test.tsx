import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { WaterEntryForm } from '../src/components/water-entry-form';
import { UnitPreferencesEditor } from '../src/components/unit-preferences-editor';
import { useAppStore } from '../src/store/useAppStore';
import { storageHealth, zustandStorage } from '../src/db/storage';
import { TextInput } from 'react-native';
import PhysicalScreen from '../src/app/(onboarding)/physical';
import { WaterSavedFeedback } from '../src/components/water-saved-feedback';
import { WaterGoalEditor } from '../src/components/water-goal-editor';
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 44, left: 0, right: 0, bottom: 34 }) }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../src/components/ui/glass-primary-button', () => { const RN = jest.requireActual('react-native'); return {
  GlassPrimaryButton: (props: any) => <RN.Pressable {...props}><RN.Text>{props.label}</RN.Text></RN.Pressable>,
}; });

jest.mock('../src/db/storage', () => {
  const values = new Map<string, string>();
  return { storageHealth: { flush: jest.fn(async () => {}) }, zustandStorage: {
    getItem: jest.fn(async (key: string) => values.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }), removeItem: jest.fn(async () => {}),
  } };
});
jest.mock('../src/i18n', () => ({ useTranslation: () => ({ language: 'en', t: (key: string, args?: Record<string, string | number>) => key.replace(/\{(\w+)\}/g, (_, index) => String(args?.[index] ?? '')) }) }));
jest.mock('@expo/ui', () => {
  const RN = jest.requireActual('react-native');
  const Picker = Object.assign(({ children, ...props }: any) => <RN.View {...props}>{children}</RN.View>, { Item: ({ label }: any) => <RN.Text>{label}</RN.Text> });
  return { Host: RN.View, Picker };
});
jest.mock('../src/components/ui/native-controls', () => { const RN = jest.requireActual('react-native'); return {
  NativeAction: ({ label, ...props }: any) => <RN.Pressable {...props}><RN.Text>{label}</RN.Text></RN.Pressable>,
  NativeNumberField: ({ initialValue, onChange, ...props }: any) => <RN.TextInput {...props} defaultValue={initialValue} onChange={onChange} />,
}; });
const mounted: renderer.ReactTestRenderer[] = [];
function screen(element: React.ReactElement) {
  let tree!: renderer.ReactTestRenderer; act(() => { tree = renderer.create(element); }); mounted.push(tree);
  const node = (id: string) => tree.root.findAll(item => item.props?.testID === id && (item.props.onPress || item.props.onValueChange || item.props.onChangeText))[0];
  return { tree, node };
}
beforeEach(async () => {
  jest.clearAllMocks(); await useAppStore.persist.rehydrate(); useAppStore.getState().resetAll();
  useAppStore.getState().setOnboarded(true); useAppStore.getState().setWaterGoal(2000);
  useAppStore.setState({ regionalSettings: { region: 'TR', measurementSystem: 'metric', temperatureUnit: 'celsius', uses24hourClock: true } });
});
afterEach(() => { for (const tree of mounted.splice(0)) act(() => tree.unmount()); jest.useRealTimers(); });
test('manual preferences save durably without changing recorded water or the goal', async () => {
  useAppStore.getState().addWater(250); const before = useAppStore.getState(); const done = jest.fn();
  const { node } = screen(<UnitPreferencesEditor onSaved={done} />);
  act(() => { node('unit-water').props.onValueChange('us-fl-oz'); node('unit-body').props.onValueChange('imperial'); node('unit-clock').props.onValueChange('12h'); });
  expect(useAppStore.getState().unitPreferences.water).toBe('system');
  await act(async () => { await node('units-save').props.onPress(); });
  const after = useAppStore.getState(); expect(after.unitPreferences).toMatchObject({ water: 'us-fl-oz', body: 'imperial', clock: '12h' });
  expect(after.consumed).toBe(before.consumed); expect(after.dailyGoal).toBe(before.dailyGoal); expect(after.todayLogs).toEqual(before.todayLogs);
  await act(async () => { await useAppStore.persist.rehydrate(); }); expect(useAppStore.getState().unitPreferences.water).toBe('us-fl-oz'); expect(done).toHaveBeenCalledTimes(1);
});
test('custom US fl oz records canonical ml once and confirms only after storage succeeds', async () => {
  useAppStore.getState().setUnitPreferences({ water: 'us-fl-oz' });
  const done = jest.fn(); const { node } = screen(<WaterEntryForm onSaved={done} />);
  act(() => node('custom-water-input').props.onChangeText('8'));
  jest.mocked(storageHealth.flush).mockRejectedValueOnce(Error('Disk full'));
  await act(async () => { await node('custom-water-save').props.onPress(); });
  expect(useAppStore.getState().consumed).toBe(236.59); expect(useAppStore.getState().waterSaveFeedback).toBeNull(); expect(done).not.toHaveBeenCalled();
  await act(async () => { await node('custom-water-save').props.onPress(); });
  expect(useAppStore.getState().todayLogs).toHaveLength(1); expect(useAppStore.getState().waterSaveFeedback).toMatchObject({ amount: 236.59 }); expect(done).toHaveBeenCalledTimes(1);
});

test('imperial profile fields save canonical kg/cm and preserve untouched original height', async () => {
  useAppStore.getState().updateProfile({ age: 24, gender: 'male', weight: 83, height: 181 });
  useAppStore.getState().setUnitPreferences({ body: 'imperial' });
  const { tree } = screen(<PhysicalScreen />);
  const inputs = () => tree.root.findAllByType(TextInput);
  expect(inputs()[1].props.value).toBe('182.98'); expect(inputs()[2].props.value).toBe('5'); expect(inputs()[3].props.value).toBe('11');
  const save = () => tree.root.findAll(node => node.props?.label === 'Devam Et' && node.props.onPress)[0];
  await act(async () => { await save().props.onPress(); });
  expect(useAppStore.getState().userProfile.height).toBe(181);
  act(() => { inputs()[1].props.onChangeText('180'); inputs()[2].props.onChangeText('6'); inputs()[3].props.onChangeText('0'); });
  await act(async () => { await save().props.onPress(); });
  expect(useAppStore.getState().userProfile).toMatchObject({ weight: 81.65, height: 183 });
});

test('the global confirmation refreshes for repeated identical amounts, then clears', () => {
  jest.useFakeTimers(); useAppStore.getState().setWaterSaveFeedback(100);
  const { tree } = screen(<WaterSavedFeedback />);
  expect(JSON.stringify(tree.toJSON())).toContain('100 ml');
  act(() => { jest.advanceTimersByTime(4000); useAppStore.getState().setWaterSaveFeedback(100); });
  act(() => jest.advanceTimersByTime(1000)); expect(useAppStore.getState().waterSaveFeedback).not.toBeNull();
  act(() => jest.advanceTimersByTime(3501)); expect(useAppStore.getState().waterSaveFeedback).toBeNull(); expect(tree.toJSON()).toBeNull();
});

test('changing units while a new profile draft is open preserves its exact metric height', async () => {
  useAppStore.getState().updateProfile({ age: 24, gender: 'male', weight: null, height: null });
  const { tree } = screen(<PhysicalScreen />);
  const inputs = () => tree.root.findAllByType(TextInput);
  act(() => { inputs()[1].props.onChangeText('83'); inputs()[2].props.onChangeText('181'); });
  act(() => { useAppStore.getState().setUnitPreferences({ body: 'imperial' }); });
  expect(inputs()[2].props.value).toBe('5'); expect(inputs()[3].props.value).toBe('11');
  const save = tree.root.findAll(node => node.props?.label === 'Devam Et' && node.props.onPress)[0];
  await act(async () => { await save.props.onPress(); });
  expect(useAppStore.getState().userProfile).toMatchObject({ weight: 83, height: 181 });
});

test('a custom daily goal entered in US fl oz stores an integer ml goal', async () => {
  useAppStore.getState().setUnitPreferences({ water: 'us-fl-oz' }); const done = jest.fn();
  const { tree, node } = screen(<WaterGoalEditor onSaved={done} />);
  act(() => node('water-goal-custom').props.onPress());
  const input = tree.root.findAll(item => item.props?.testID === 'water-goal-input' && item.props.onChange)[0];
  act(() => input.props.onChange('100'));
  await act(async () => { await node('water-goal-save').props.onPress(); });
  expect(useAppStore.getState().waterGoalMl).toBe(2957); expect(done).toHaveBeenCalledTimes(1);
});

test('regional refresh cannot write initial defaults before app storage finishes loading', () => {
  useAppStore.setState({ hasHydrated: false }); jest.mocked(zustandStorage.setItem).mockClear();
  useAppStore.getState().refreshRegionalSettings();
  expect(zustandStorage.setItem).not.toHaveBeenCalled(); expect(useAppStore.getState().hasHydrated).toBe(false);
  useAppStore.setState({ hasHydrated: true });
});
