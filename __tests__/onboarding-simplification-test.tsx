import React from 'react';
import { Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import OnboardingLayout from '../src/app/(onboarding)/_layout';
import renderer, { act } from 'react-test-renderer';
import LifestyleScreen from '../src/app/(onboarding)/lifestyle';
import GeneratingScreen from '../src/app/(onboarding)/generating';

const mockPush = jest.fn();
const mockUpdate = jest.fn();
const mockSetBase = jest.fn();
const mockState = {
  userProfile: { age: 24, gender: 'male', weight: 83, height: 180, activityLevel: 'moderate', sweatLevel: 'moderate',
    exerciseDuration: 120, caffeineIntake: 6, alcoholIntake: 4, wakeUpTime: '07:00', bedTime: '23:00', city: '', hasFever: false },
  dailyGoal: 2700, updateProfile: mockUpdate, setBaseGoal: mockSetBase,
};
jest.mock('../src/components/FluidPlanSettings', () => ({ FluidPlanSettings: () => null }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), Stack: () => null }));
jest.mock('../src/i18n', () => ({ useTranslation: () => ({ t: (text: string) => text }) }));
jest.mock('../src/store/useAppStore', () => ({
  useAppStore: (selector: (state: typeof mockState) => unknown) => selector(mockState),
}));
beforeEach(() => { mockPush.mockClear(); mockUpdate.mockClear(); mockSetBase.mockClear(); });
const labels = (tree: renderer.ReactTestRenderer) => tree.root.findAllByType(Text).map((node) => node.props.children).flat().join(' ');

it('asks only useful lifestyle questions and does not overwrite legacy routine fields', () => {
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<LifestyleScreen />); });
  const text = labels(tree!);
  expect(StyleSheet.flatten(tree!.root.findByType(ScrollView).props.contentContainerStyle).paddingTop).toBe(24);
  expect(text).toContain('AKTİVİTE SEVİYESİ');
  expect(text).not.toContain('TERLEME EĞİLİMİ');
  for (const removed of ['GÜNLÜK EGZERSİZ', 'GÜNLÜK KAFEİN', 'GÜNLÜK ALKOL']) expect(text).not.toContain(removed);
  act(() => tree!.root.findAllByType(TouchableOpacity).at(-1)!.props.onPress());
  expect(mockUpdate).toHaveBeenCalledWith({ activityLevel: 'moderate' });
  expect(mockPush).toHaveBeenCalledWith('/(onboarding)/sleep');
  act(() => tree!.unmount());
});
it('shows a ready target immediately instead of waiting for pretend analysis', () => {
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<GeneratingScreen />); });
  expect(mockSetBase).toHaveBeenCalledWith(2000);
  expect(tree!.root.findByType(ScrollView).props.contentInsetAdjustmentBehavior).toBe('never');
  expect(labels(tree!)).toContain('Planınız hazır.');
  expect(labels(tree!)).toContain('2700');
  expect(labels(tree!)).not.toContain('analiz ediliyor');
  act(() => tree!.root.findAllByType(TouchableOpacity).at(-1)!.props.onPress());
  expect(mockPush).toHaveBeenCalledWith('/(onboarding)/permissions');
  act(() => tree!.unmount());
});
it('keeps onboarding navigation inside the top and bottom safe-area boundary', () => {
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<OnboardingLayout />); });
  expect(tree!.root.findByType(SafeAreaView).props.edges).toEqual(['top', 'bottom']);
  act(() => tree!.unmount());
});
