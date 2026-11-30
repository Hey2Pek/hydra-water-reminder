import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Alert, Linking } from 'react-native';
import { WeatherAttribution } from '../src/components/weather-attribution';

const attribution = { markURL: 'https://weatherkit.apple.com/assets/branding/en/Apple_Weather_mark_Dark.svg',
  legalPageURL: 'https://weatherkit.apple.com/legal-attribution.html' };
let mockState: { weatherProvider: string | null; weatherAttribution: typeof attribution | null };
jest.mock('../src/store/useAppStore', () => ({ useAppStore: (select: (state: typeof mockState) => unknown) => select(mockState) }));
jest.mock('../src/i18n', () => ({ useTranslation: () => ({ t: (text: string) => text }) }));
beforeEach(() => { mockState = { weatherProvider: 'apple-weather', weatherAttribution: attribution }; });
afterEach(() => jest.restoreAllMocks());

it('uses the SDK-provided Apple mark and legal attribution links', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  let tree!: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<WeatherAttribution />); });
  const links = tree.root.findAll(node => node.props.accessibilityRole === 'link' && typeof node.props.onPress === 'function');
  const unique = [...new Map(links.map(node => [node.props.accessibilityLabel, node])).values()];
  expect(unique).toHaveLength(2);
  expect(unique[0].props.accessibilityLabel).toBe('Hava verisi: Apple Weather');
  const mark = tree.root.findAll(node => node.props.source?.uri === attribution.markURL);
  expect(mark.length).toBeGreaterThan(0);
  await act(async () => { for (const link of unique) link.props.onPress(); });
  expect(open).toHaveBeenCalledWith(attribution.legalPageURL);
  act(() => tree.unmount());
});
it('handles an unavailable browser without an unhandled rejection', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('Unavailable'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  let tree!: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<WeatherAttribution />); });
  const link = tree.root.findAll(node => node.props.accessibilityRole === 'link' && typeof node.props.onPress === 'function')[0];
  await act(async () => { link.props.onPress(); });
  expect(alert).toHaveBeenCalledWith('Bağlantı açılamadı.');
  act(() => tree.unmount());
});
it('does not relabel old or tampered weather data as Apple Weather', () => {
  mockState.weatherProvider = null;
  let tree!: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<WeatherAttribution />); });
  expect(tree.toJSON()).toBeNull();
  act(() => tree.unmount());
  mockState = { weatherProvider: 'apple-weather', weatherAttribution: { ...attribution, legalPageURL: 'javascript:alert(1)' } };
  act(() => { tree = renderer.create(<WeatherAttribution />); });
  expect(tree.toJSON()).toBeNull();
  act(() => tree.unmount());
});
