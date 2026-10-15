import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { GlassPrimaryButton } from '../src/components/ui/glass-primary-button';
import { colors } from '../src/design-system/theme/colors';
import { glassLayout } from '../src/design-system/theme/spacing';

let mockGlass = true;
jest.mock('../src/components/ui/liquid-glass', () => ({
  useLiquidGlass: () => mockGlass,
  AdaptiveGlassSurface: (props: any) => {
    const React = jest.requireActual<typeof import('react')>('react');
    return React.createElement('GlassSurface', props);
  },
}));
const legacy = { marginTop: 16, paddingVertical: 18, borderRadius: 16, backgroundColor: colors.primary };
function mount(disabled = false) {
  const onPress = jest.fn();
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<GlassPrimaryButton label="Devam Et" onPress={onPress}
    disabled={disabled} style={legacy} textStyle={{ fontSize: 17 }} testID="continue" />); });
  return { tree: tree!, onPress };
}
beforeEach(() => { mockGlass = true; });
it('keeps lifestyle margins outside native glass and centers the touch target', () => {
  const { tree, onPress } = mount();
  const surface = tree.root.findByType('GlassSurface' as any);
  expect(StyleSheet.flatten(surface.props.style).marginTop).toBe(16);
  expect(surface.props.tintColor).toBe(colors.primary);
  const button = surface.props.children;
  const content = StyleSheet.flatten(button.props.style({ pressed: false }));
  expect(content.marginTop).toBeUndefined();
  expect(content.minHeight).toBe(glassLayout.actionSize);
  expect(content.justifyContent).toBe('center');
  expect(content.height).toBeUndefined(); // Large text can increase the height.
  expect(StyleSheet.flatten(tree.root.findByType(Text).props.style).color).toBe(colors.textInverse);
  act(() => button.props.onPress());
  expect(onPress).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
test.each([false, true])('preserves the opaque fallback with disabled=%s', (disabled) => {
  mockGlass = !disabled ? false : true;
  const { tree } = mount(disabled);
  expect(tree.root.findAllByType('GlassSurface' as any)).toHaveLength(0);
  const button = tree.root.findByType(TouchableOpacity);
  expect(StyleSheet.flatten(button.props.style)).toEqual(legacy);
  expect(button.props.disabled).toBe(disabled);
  act(() => tree.unmount());
});
it('does not leak a native tint prop to Android Views', () => {
  const { AdaptiveGlassSurface } = jest.requireActual('../src/components/ui/liquid-glass.tsx');
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<AdaptiveGlassSurface tintColor={colors.primary}><Text>Label</Text></AdaptiveGlassSurface>); });
  expect(tree!.root.findByType(View).props.tintColor).toBeUndefined();
  act(() => tree!.unmount());
});
