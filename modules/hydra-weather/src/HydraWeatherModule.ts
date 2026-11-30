import { requireOptionalNativeModule } from 'expo';

export interface HydraWeatherNativeModule {
  currentWeather(requestId: string, latitude: number, longitude: number): Promise<unknown>;
  searchCity(requestId: string, city: string): Promise<unknown>;
  cancelRequest(requestId: string): Promise<void>;
}

// Old binaries, Expo Go and non-Apple platforms must still open the water tracker.
export default requireOptionalNativeModule<HydraWeatherNativeModule>('HydraWeather');
