import React from 'react';
import { AccessibilityInfo, StyleSheet, View, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { AdaptiveGlassSurface, LiquidGlassProvider } from '../src/components/ui/liquid-glass.ios';

let mockSupported = true;
let mockApiAvailable = true;
let mockThrow = false;
jest.mock('expo-glass-effect', () => ({
  GlassView: (props: any) => jest.requireActual<typeof import('react')>('react').createElement('NativeGlassSurface', props),
  isLiquidGlassAvailable: () => { if (mockThrow) throw Error('Older binary'); return mockSupported; },
  isGlassEffectAPIAvailable: () => mockApiAvailable,
}));

let changePreference: ((value: boolean) => void) | undefined;
const remove = jest.fn();
beforeEach(() => {
  mockSupported = true; mockApiAvailable = true; mockThrow = false;
  changePreference = undefined; remove.mockClear();
  jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false).mockClear();
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((event: string, callback: (value: boolean) => void) => {
    if (event === 'reduceTransparencyChanged') changePreference = callback;
    return { remove };
  }) as any);
});
afterEach(() => jest.restoreAllMocks());
const legacy = { backgroundColor: '#fff', padding: 16, borderRadius: 24 };
function mount() {
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<LiquidGlassProvider>
    <AdaptiveGlassSurface testID="surface" tintColor="#1B60D1" style={legacy}><Text>Readable content</Text></AdaptiveGlassSurface>
  </LiquidGlassProvider>); });
  return tree!;
}
const native = (tree: renderer.ReactTestRenderer) => tree.root.findAll((node) => node.type === 'NativeGlassSurface' as any);

it('starts opaque until accessibility is known, then uses real native glass', async () => {
  const tree = mount();
  expect(native(tree)).toHaveLength(0);
  await act(async () => { await Promise.resolve(); });
  expect(native(tree)).toHaveLength(1);
  expect(native(tree)[0].props.glassEffectStyle).toBe('regular');
  expect(native(tree)[0].props.tintColor).toBe('#1B60D1');
  expect(StyleSheet.flatten(native(tree)[0].props.style).backgroundColor).toBe('transparent');
  act(() => tree.unmount());
  expect(remove).toHaveBeenCalledTimes(1);
});
test.each(['system', 'api', 'binary'] as const)('keeps the original surface when %s support is absent', async (reason) => {
  mockSupported = reason !== 'system'; mockApiAvailable = reason !== 'api'; mockThrow = reason === 'binary';
  const tree = mount();
  await act(async () => { await Promise.resolve(); });
  expect(native(tree)).toHaveLength(0);
  const fallback = tree.root.findAllByType(View).find((node) => node.props.testID === 'surface')!;
  expect(StyleSheet.flatten(fallback.props.style)).toEqual({ ...legacy, backgroundColor: '#FFFFFF' });
  expect(fallback.props.tintColor).toBeUndefined();
  expect(AccessibilityInfo.isReduceTransparencyEnabled).not.toHaveBeenCalled();
  act(() => tree.unmount());
});
it('responds live to Reduce Transparency without replacing the navigator', async () => {
  const tree = mount();
  await act(async () => { await Promise.resolve(); });
  expect(native(tree)).toHaveLength(1);
  act(() => changePreference!(true));
  expect(native(tree)).toHaveLength(0);
  act(() => changePreference!(false));
  expect(native(tree)).toHaveLength(1);
  act(() => tree.unmount());
});
it('ignores a stale initial preference read after an accessibility change', async () => {
  let resolve: (value: boolean) => void = () => {};
  jest.mocked(AccessibilityInfo.isReduceTransparencyEnabled).mockReturnValue(new Promise((done) => { resolve = done; }));
  const tree = mount();
  act(() => changePreference!(true));
  await act(async () => { resolve(false); });
  expect(native(tree)).toHaveLength(0);
  act(() => tree.unmount());
});
it('keeps the original surface if the accessibility query fails', async () => {
  jest.mocked(AccessibilityInfo.isReduceTransparencyEnabled).mockRejectedValue(Error('Unavailable'));
  const tree = mount();
  await act(async () => { await Promise.resolve(); });
  expect(native(tree)).toHaveLength(0);
  act(() => tree.unmount());
});
it('uses a plain View on Android/web without loading any glass view', () => {
  const fallback = jest.requireActual('../src/components/ui/liquid-glass.tsx');
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(React.createElement(fallback.AdaptiveGlassSurface, { style: legacy, testID: 'android' }, <Text>Content</Text>)); });
  expect(fallback.useLiquidGlass()).toBe(false);
  expect(StyleSheet.flatten(tree!.root.findByType(View).props.style)).toEqual(legacy);
  expect(native(tree!)).toHaveLength(0);
  act(() => tree!.unmount());
});
