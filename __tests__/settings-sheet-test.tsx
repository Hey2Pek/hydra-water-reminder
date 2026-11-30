import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { SettingsSheet } from '../src/components/settings-sheet';
import { colors } from '../src/design-system/theme/colors';

let mockGlass = false;
const mockTiming = jest.fn((value: number, _config: unknown, done?: (finished: boolean) => void) => { done?.(true); return value; });
const mockSpring = jest.fn((value: number, _config: unknown, done?: (finished: boolean) => void) => { done?.(true); return value; });
const mockGesture: Record<string, (...args: any[]) => void> = {};
jest.mock('react-native/Libraries/Modal/Modal', () => {
  const React = jest.requireActual('react');
  return { __esModule: true, default: function MockModal(props: any) { return React.createElement('Modal', props, props.visible ? props.children : null); } };
});
jest.mock('../src/i18n', () => ({ useTranslation: () => ({ t: (s: string) => s }) }));
jest.mock('../src/components/ui/liquid-glass', () => ({
  useLiquidGlass: () => mockGlass, AdaptiveGlassSurface: jest.requireActual('react-native').View,
}));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (fn: (...args: any[]) => void, ...args: any[]) => fn(...args) }));
jest.mock('react-native-reanimated', () => ({
  __esModule: true, default: { View: jest.requireActual('react-native').View },
  Easing: { bezier: () => 'sheet-curve' }, ReduceMotion: { System: 'system' }, cancelAnimation: jest.fn(),
  useSharedValue: (initial: number) => {
    const ref = jest.requireActual('react').useRef(null);
    if (!ref.current) { let value = initial; ref.current = { get: () => value, set: (next: number) => { value = next; } }; }
    return ref.current;
  },
  useAnimatedStyle: (fn: () => unknown) => fn(),
  withTiming: (...args: Parameters<typeof mockTiming>) => mockTiming(...args),
  withSpring: (...args: Parameters<typeof mockSpring>) => mockSpring(...args),
}));
jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual('react-native').View,
  GestureDetector: ({ children }: any) => children,
  Gesture: { Pan: () => {
    const chain: Record<string, any> = {};
    for (const key of ['activeOffsetY', 'onStart', 'onUpdate', 'onEnd', 'onFinalize']) {
      chain[key] = (arg: any) => { mockGesture[key] = arg; return chain; };
    }
    return chain;
  } },
}));

beforeEach(() => { jest.clearAllMocks(); mockGlass = false; });
it('keeps the dimmer static while only the sheet moves, and retains contents during close', () => {
  const onClose = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  const element = (visible: boolean) => <SettingsSheet visible={visible} onClose={onClose} style={{ height: 300 }}><Text>Profile</Text></SettingsSheet>;
  act(() => { tree = renderer.create(element(true)); });
  expect(tree.root.findByType(Modal).props.animationType).toBe('none');
  expect(tree.root.findByType(Modal).props.visible).toBe(true);
  act(() => tree.root.findByType(Modal).props.onShow());
  const backdrop = tree.root.findAll(n => n.props.testID === 'settings-sheet-backdrop' && typeof n.props.onPress === 'function')[0];
  const style = StyleSheet.flatten(backdrop.props.style);
  expect(style.backgroundColor).toBe(colors.overlay);
  expect(style.transform).toBeUndefined();
  expect(style.opacity).toBeUndefined();
  expect(mockTiming).toHaveBeenCalledWith(0, expect.objectContaining({ duration: 300, reduceMotion: 'system' }), expect.any(Function));
  act(() => backdrop.props.onPress());
  expect(onClose).toHaveBeenCalledTimes(1);
  act(() => tree.update(element(false)));
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
  act(() => tree.unmount());
});
it('preserves the glass dimmer and drag-to-dismiss without moving the backdrop', () => {
  mockGlass = true;
  const onClose = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<SettingsSheet visible onClose={onClose} style={{ height: 300 }}><View /></SettingsSheet>); });
  const backdrop = tree.root.findAll(n => n.props.testID === 'settings-sheet-backdrop' && typeof n.props.onPress === 'function')[0];
  expect(StyleSheet.flatten(backdrop.props.style).backgroundColor).toBe(colors.glassOverlay);
  act(() => { mockGesture.onStart(); mockGesture.onUpdate({ translationY: 150 }); mockGesture.onEnd({ velocityY: 0 }); });
  expect(onClose).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
