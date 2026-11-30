/** Storage and calculations remain ml, kg, cm, m/km and 24-hour local time. */
export const ML_PER_US_FL_OZ = 29.5735295625;
export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;
export const KM_PER_MILE = 1.609344;
export function metricDistance(value: number, baseUnit: 'm' | 'km', imperial: boolean) { return imperial ? value * (baseUnit === 'm' ? 0.9144 : KM_PER_MILE) : value; }
export function displayDistance(value: number, baseUnit: 'm' | 'km', imperial: boolean) { return imperial ? value / (baseUnit === 'm' ? 0.9144 : KM_PER_MILE) : value; }
export interface UnitPreferences {
  water: 'system' | 'ml' | 'us-fl-oz';
  body: 'system' | 'metric' | 'imperial';
  clock: 'system' | '12h' | '24h';
  temperature: 'system' | 'celsius' | 'fahrenheit';
}
export interface RegionalSettings {
  region: string | null;
  measurementSystem: 'metric' | 'us' | 'uk' | null;
  uses24hourClock: boolean | null;
  temperatureUnit: 'celsius' | 'fahrenheit' | null;
}
export const defaultUnitPreferences: UnitPreferences = { water: 'system', body: 'system', clock: 'system', temperature: 'system' };
export function normalizeUnitPreferences(raw: unknown): UnitPreferences {
  const value = raw && typeof raw === 'object' ? raw as Partial<UnitPreferences> : {};
  return {
    water: value.water === 'ml' || value.water === 'us-fl-oz' ? value.water : 'system',
    body: value.body === 'metric' || value.body === 'imperial' ? value.body : 'system',
    clock: value.clock === '12h' || value.clock === '24h' ? value.clock : 'system',
    temperature: value.temperature === 'celsius' || value.temperature === 'fahrenheit' ? value.temperature : 'system',
  };
}
export function resolveUnits(preferences: UnitPreferences = defaultUnitPreferences, region?: RegionalSettings) {
  preferences = normalizeUnitPreferences(preferences);
  // Respect an explicit OS measurement preference before falling back to region.
  const us = region?.measurementSystem ? region.measurementSystem === 'us' : region?.region === 'US';
  return {
    water: preferences.water === 'system' ? us ? 'us-fl-oz' : 'ml' : preferences.water,
    body: preferences.body === 'system' ? us ? 'imperial' : 'metric' : preferences.body,
    hour12: preferences.clock === 'system' ? region?.uses24hourClock == null ? region?.region === 'US' : !region.uses24hourClock : preferences.clock === '12h',
    temperature: preferences.temperature === 'system' ? region?.temperatureUnit ?? (us ? 'fahrenheit' : 'celsius') : preferences.temperature,
  } as const;
}
export type ResolvedUnits = ReturnType<typeof resolveUnits>;
export function waterValue(ml: number, unit: ResolvedUnits['water']): number { return unit === 'ml' ? ml : ml / ML_PER_US_FL_OZ; }
export function waterMl(value: number, unit: ResolvedUnits['water']): number { return unit === 'ml' ? value : Math.round(value * ML_PER_US_FL_OZ * 100) / 100; }
export function decimalInput(raw: string): number | null {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(raw.trim())) return null;
  const number = Number(raw.trim().replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}
export function parseWaterInput(raw: string, unit: ResolvedUnits['water']): number | null {
  const value = decimalInput(raw);
  if (value === null) return null;
  const ml = waterMl(value, unit);
  return ml >= 1 && ml <= 5000 ? ml : null;
}
export function displayNumber(value: number, locale = 'en-US', digits = 1): string {
  return new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: digits }).format(value);
}
export function waterLabel(ml: number, units: ResolvedUnits, locale = 'en-US'): string {
  return `${displayNumber(waterValue(ml, units.water), locale, units.water === 'ml' ? 2 : 1)} ${units.water === 'ml' ? 'ml' : 'US fl oz'}`;
}
export function clockLabel(raw: string, hour12: boolean): string {
  const [hour, minute] = raw.split(':').map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return raw;
  return hour12 ? `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}` : `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
export function bodyDraft(weight: number | null, height: number | null, imperial: boolean) {
  const inches = height == null ? null : Math.round(height / CM_PER_INCH);
  return {
    weight: weight == null ? '' : String(imperial ? Math.round(weight / KG_PER_LB * 100) / 100 : weight),
    height: height == null ? '' : String(imperial ? Math.floor(inches! / 12) : height),
    inches: inches == null ? '' : String(inches % 12),
  };
}
export function metricBodyInput(weight: string, height: string, inches: string, imperial: boolean, original?: { weight: number | null; height: number | null }) {
  if (!imperial) return { weight, height };
  const lb = decimalInput(weight), ft = decimalInput(height), extra = decimalInput(inches || '0');
  const converted = {
    weight: !weight.trim() ? '' : lb == null ? 'invalid' : String(Math.round(lb * KG_PER_LB * 100) / 100),
    height: !height.trim() && !inches.trim() ? '' : ft == null || extra == null || !Number.isInteger(ft) || !Number.isInteger(extra) || extra >= 12 ? 'invalid'
      : String(Math.round((ft * 12 + extra) * CM_PER_INCH)),
  };
  if (original) {
    const unchanged = bodyDraft(original.weight, original.height, true);
    if (weight === unchanged.weight) converted.weight = original.weight == null ? '' : String(original.weight);
    if (height === unchanged.height && inches === unchanged.inches) converted.height = original.height == null ? '' : String(original.height);
  }
  return converted;
}
