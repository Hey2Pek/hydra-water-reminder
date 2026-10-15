import React from 'react';
import { TextInput, TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import PhysicalScreen from '../src/app/(onboarding)/physical';

const mockPush = jest.fn();
const mockUpdate = jest.fn();
const mockState = {
  userProfile: { age: null, weight: null, height: null, gender: null },
  updateProfile: mockUpdate,
};
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../src/i18n', () => ({ useTranslation: () => ({ t: (text: string) => text }) }));
jest.mock('../src/store/useAppStore', () => ({
  useAppStore: (selector: (state: typeof mockState) => unknown) => selector(mockState),
}));

describe('physical profile form validation', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockUpdate.mockClear();
  });
  it('keeps invalid drafts on screen and saves only complete valid numbers', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => { tree = renderer.create(<PhysicalScreen />); });
    const inputs = () => tree!.root.findAllByType(TextInput);
    const buttons = () => tree!.root.findAllByType(TouchableOpacity);
    act(() => {
      inputs()[0].props.onChangeText('24');
      inputs()[1].props.onChangeText('1..2');
      inputs()[2].props.onChangeText('175');
      buttons()[0].props.onPress();
    });
    expect(buttons().at(-1)!.props.disabled).toBe(true);
    act(() => { buttons().at(-1)!.props.onPress(); });
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
    act(() => { inputs()[1].props.onChangeText('83,5'); });
    expect(buttons().at(-1)!.props.disabled).toBe(false);
    act(() => { buttons().at(-1)!.props.onPress(); });
    expect(mockUpdate).toHaveBeenCalledWith({ age: 24, weight: 83.5, height: 175, gender: 'male' });
    expect(mockPush).toHaveBeenCalledWith('/(onboarding)/lifestyle');
    act(() => { tree!.unmount(); });
  });
});
