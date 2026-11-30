import { getCalendars, getLocales } from 'expo-localization';
import type { RegionalSettings } from './units';

export function readDeviceRegion(): RegionalSettings {
  try {
    const locale = getLocales()[0];
    return { region: locale?.regionCode ?? null, measurementSystem: locale?.measurementSystem ?? null,
      uses24hourClock: typeof getCalendars === 'function' ? getCalendars()[0]?.uses24hourClock ?? null : null,
      temperatureUnit: locale?.temperatureUnit ?? null };
  } catch { return { region: null, measurementSystem: null, uses24hourClock: null, temperatureUnit: null }; }
}
