import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Alert, Linking } from 'react-native';
import { WeatherAttribution } from '../src/components/weather-attribution';

jest.mock('../src/i18n', () => ({ useTranslation: () => ({ t: (text: string) => text }) }));

afterEach(() => jest.restoreAllMocks());

it('opens accessible data-source and licence links', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<WeatherAttribution />); });
  const links = tree!.root.findAll(node => node.props.accessibilityRole === 'link' && typeof node.props.onPress === 'function');
  // Host nodes can repeat composite props; select each distinct label once.
  const unique = [...new Map(links.map(node => [node.props.accessibilityLabel, node])).values()];
  expect(unique).toHaveLength(2);
  await act(async () => { for (const link of unique) link.props.onPress(); });
  expect(open).toHaveBeenCalledWith('https://open-meteo.com/');
  expect(open).toHaveBeenCalledWith('https://creativecommons.org/licenses/by/4.0/');
  act(() => tree!.unmount());
});

it('handles an unavailable browser without an unhandled rejection', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('Unavailable'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<WeatherAttribution />); });
  const link = tree!.root.findAll(node => node.props.accessibilityRole === 'link' && typeof node.props.onPress === 'function')[0];
  await act(async () => { link.props.onPress(); });
  expect(alert).toHaveBeenCalledWith('Bağlantı açılamadı.');
  act(() => tree!.unmount());
});
