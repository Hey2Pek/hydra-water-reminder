import { Platform } from 'react-native';
import AppleWeather from '../modules/hydra-weather';
import { fetchHourlyWeatherForCoordinates, fetchHourlyWeatherForCity, geocodeCity } from '../src/core/weather/weatherService';
import { isAppleWeatherURL } from '../src/core/weather/attribution';

jest.mock('../modules/hydra-weather', () => ({ __esModule: true, default: {
  currentWeather: jest.fn(), searchCity: jest.fn(), cancelRequest: jest.fn(async () => {}),
} }));
const native = jest.mocked(AppleWeather!);
const attribution = { markURL: 'https://weatherkit.apple.com/assets/branding/en/Apple_Weather_mark_Dark.svg',
  legalPageURL: 'https://weatherkit.apple.com/legal-attribution.html' };
const reply = (humidity = 85) => ({ current: { timestamp: 1700000000000, temperature: 35,
  humidity, apparentTemperature: 42 }, attribution });

beforeEach(() => {
  jest.clearAllMocks();
  native.currentWeather.mockResolvedValue(reply());
});
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

it('sends only two-decimal coordinates to native WeatherKit, with no profile data', async () => {
  await fetchHourlyWeatherForCoordinates(40.1956, 29.0623);
  expect(native.currentWeather).toHaveBeenCalledWith(expect.any(String), 40.2, 29.06);
  expect(native.currentWeather.mock.calls[0]).toHaveLength(3);
});
it('uses Apple city search before weather, also rounding manually geocoded coordinates', async () => {
  native.searchCity.mockResolvedValue({ latitude: 40.1956, longitude: 29.0623, locationName: 'Bursa' });
  const result = await fetchHourlyWeatherForCity('  Bursa  ');
  expect(native.searchCity).toHaveBeenCalledWith(expect.any(String), 'Bursa');
  expect(native.currentWeather).toHaveBeenCalledWith(expect.any(String), 40.2, 29.06);
  expect(result.locationName).toBe('Bursa');
});
it('retains native observation time and required attribution without unused hourly forecasts', async () => {
  const weather = await fetchHourlyWeatherForCoordinates(40, 29);
  expect(weather.current).toEqual(reply().current);
  expect(weather.attribution).toEqual(attribution);
  expect(weather.hourly).toEqual([]);
});
it.each([NaN, Infinity, -1, 101])('rejects invalid humidity %s', async humidity => {
  native.currentWeather.mockResolvedValue(reply(humidity));
  await expect(fetchHourlyWeatherForCoordinates(40, 29)).rejects.toMatchObject({ code: 'invalid-response' });
});
it('rejects missing observation time and missing legal attribution', async () => {
  native.currentWeather.mockResolvedValue({ current: { temperature: 35, humidity: 85, apparentTemperature: 42 }, attribution });
  await expect(fetchHourlyWeatherForCoordinates(40, 29)).rejects.toMatchObject({ code: 'invalid-response' });
  native.currentWeather.mockResolvedValue({ ...reply(), attribution: null });
  await expect(fetchHourlyWeatherForCoordinates(40, 29)).rejects.toMatchObject({ code: 'invalid-response' });
});
it('does not start an already aborted request', async () => {
  const controller = new AbortController(); controller.abort();
  await expect(fetchHourlyWeatherForCoordinates(40, 29, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  expect(native.currentWeather).not.toHaveBeenCalled();
});
it('cancels the native request on abort and ignores a late native reply', async () => {
  let finish!: (value: unknown) => void;
  native.currentWeather.mockReturnValue(new Promise(resolve => { finish = resolve; }));
  const controller = new AbortController();
  const pending = fetchHourlyWeatherForCoordinates(40, 29, controller.signal);
  await Promise.resolve(); controller.abort();
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(native.cancelRequest).toHaveBeenCalledWith(native.currentWeather.mock.calls[0][0]);
  finish(reply()); await Promise.resolve();
});
it('times out and cancels a hung native request', async () => {
  jest.useFakeTimers();
  native.currentWeather.mockReturnValue(new Promise(() => {}));
  const pending = fetchHourlyWeatherForCoordinates(40, 29);
  const assertion = expect(pending).rejects.toMatchObject({ code: 'network' });
  await Promise.resolve(); jest.advanceTimersByTime(20_000); await assertion;
  expect(native.cancelRequest).toHaveBeenCalledTimes(1);
});
it('surfaces offline and city-not-found errors without a provider fallback', async () => {
  native.currentWeather.mockRejectedValue(Error('Offline'));
  await expect(fetchHourlyWeatherForCoordinates(40, 29)).rejects.toMatchObject({ code: 'network' });
  native.searchCity.mockRejectedValue({ code: 'ERR_CITY_NOT_FOUND' });
  await expect(geocodeCity('Nowhere')).rejects.toMatchObject({ code: 'not-found' });
});
it('fails gracefully on non-iOS platforms without starting an Apple request', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await expect(fetchHourlyWeatherForCoordinates(40, 29)).rejects.toMatchObject({ code: 'unavailable' });
  expect(native.currentWeather).not.toHaveBeenCalled();
});
it('rejects invalid coordinates and city queries before native requests', async () => {
  await expect(fetchHourlyWeatherForCoordinates(91, 29)).rejects.toMatchObject({ code: 'invalid-response' });
  await expect(geocodeCity('a')).rejects.toMatchObject({ code: 'not-found' });
  expect(native.currentWeather).not.toHaveBeenCalled(); expect(native.searchCity).not.toHaveBeenCalled();
});
it.each(['http://apple.com/', 'https://apple.com.example.org/', 'javascript:alert(1)', 'https://user@apple.com/',
  'https://apple.com:9999/', 'https://notapple.com/'])('rejects unsafe attribution URL %s', url => {
  expect(isAppleWeatherURL(url)).toBe(false);
});
