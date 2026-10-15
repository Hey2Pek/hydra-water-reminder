import * as Location from 'expo-location';
import { refreshAutomaticLocationIfAllowed, syncLocationObservation } from '../src/core/location/locationService';
import { fetchHourlyWeatherForCoordinates } from '../src/core/weather/weatherService';
const mockState = { locationRevision: 3, lastLocation: null, userProfile: {},
  checkAndResetDay: jest.fn(), setLocationMode: jest.fn(), applyLocationWeather: jest.fn() };
jest.mock('../src/store/useAppStore', () => ({ useAppStore: { getState: () => mockState } }));
jest.mock('../src/core/weather/weatherService', () => ({ fetchHourlyWeatherForCoordinates: jest.fn(), fetchHourlyWeatherForCity: jest.fn() }));
jest.mock('expo-location', () => ({ Accuracy: { Balanced: 3 }, getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(), getLastKnownPositionAsync: jest.fn(), reverseGeocodeAsync: jest.fn() }));
beforeEach(() => { jest.clearAllMocks(); mockState.locationRevision = 3; });
it('discards weather arriving after location consent changed', async () => {
  let finish!: (value: any) => void;
  jest.mocked(fetchHourlyWeatherForCoordinates).mockReturnValue(new Promise(resolve => { finish = resolve; }));
  const pending = syncLocationObservation({ latitude: 40.12345, longitude: 29.12345, mode: 'automatic' });
  mockState.locationRevision++;
  finish({ current: { timestamp: Date.now(), temperature: 35, humidity: 80 } });
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(mockState.applyLocationWeather).not.toHaveBeenCalled();
  expect(mockState.setLocationMode).not.toHaveBeenCalled();
  expect(fetchHourlyWeatherForCoordinates).toHaveBeenCalledWith(40.12, 29.12, undefined);
});
it('does not acquire location if preferences change during a permission check', async () => {
  let finish!: (value: any) => void;
  jest.mocked(Location.getForegroundPermissionsAsync).mockReturnValue(new Promise(resolve => { finish = resolve; }));
  const pending = refreshAutomaticLocationIfAllowed();
  mockState.locationRevision++;
  finish({ granted: true });
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  expect(mockState.applyLocationWeather).not.toHaveBeenCalled();
});
