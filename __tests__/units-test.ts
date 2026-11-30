import { bodyDraft, clockLabel, defaultUnitPreferences, displayDistance, metricBodyInput, metricDistance,
  normalizeUnitPreferences, parseWaterInput, resolveUnits, waterLabel, waterMl, waterValue, type RegionalSettings } from '../src/core/units';

const us: RegionalSettings = { region: 'US', measurementSystem: 'us', uses24hourClock: false, temperatureUnit: 'fahrenheit' };
const tr: RegionalSettings = { region: 'TR', measurementSystem: 'metric', uses24hourClock: true, temperatureUnit: 'celsius' };
test('automatic uses OS region, measurements and clock independently of app language', () => {
  expect(resolveUnits(defaultUnitPreferences, us)).toEqual({ water: 'us-fl-oz', body: 'imperial', hour12: true, temperature: 'fahrenheit' });
  expect(resolveUnits(defaultUnitPreferences, tr)).toEqual({ water: 'ml', body: 'metric', hour12: false, temperature: 'celsius' });
  expect(resolveUnits(defaultUnitPreferences, { ...us, measurementSystem: 'metric', uses24hourClock: true })).toMatchObject({ water: 'ml', body: 'metric', hour12: false });
});
test('manual choices override the system and corrupted preferences fall back safely', () => {
  expect(resolveUnits({ water: 'ml', body: 'metric', clock: '24h', temperature: 'celsius' }, us)).toEqual({ water: 'ml', body: 'metric', hour12: false, temperature: 'celsius' });
  expect(normalizeUnitPreferences({ water: 'gallon', body: 'bad', clock: 12 })).toEqual(defaultUnitPreferences);
  expect(resolveUnits()).toEqual({ water: 'ml', body: 'metric', hour12: false, temperature: 'celsius' });
});
test('US fluid ounces use the US conversion, not Imperial ounces or gallons', () => {
  expect(waterMl(8, 'us-fl-oz')).toBe(236.59);
  expect(waterValue(236.5882365, 'us-fl-oz')).toBeCloseTo(8, 9);
  expect(waterLabel(236.59, resolveUnits({ ...defaultUnitPreferences, water: 'us-fl-oz' }), 'en-US')).toBe('8 US fl oz');
  expect(waterLabel(250, resolveUnits(), 'tr-TR')).toBe('250 ml');
});
test.each(['', 'abc', '-1', '0', '5001', '1e3', '12 oz'])('rejects malformed ml amount %s', raw => {
  expect(parseWaterInput(raw, 'ml')).toBeNull();
});
test('custom oz input converts once and preserves the existing ml sanity bounds', () => {
  expect(parseWaterInput('8', 'us-fl-oz')).toBe(236.59);
  expect(parseWaterInput('8,5', 'us-fl-oz')).toBe(251.38);
  expect(parseWaterInput('0.01', 'us-fl-oz')).toBeNull();
  expect(parseWaterInput('170', 'us-fl-oz')).toBeNull();
  expect(parseWaterInput('5000', 'ml')).toBe(5000);
});
test.each([['00:00','12:00 AM'],['12:00','12:00 PM'],['18:05','6:05 PM'],['07:00','7:00 AM']])('formats %s without changing stored clock values', (clock, expected) => {
  expect(clockLabel(clock, true)).toBe(expected);
  expect(clockLabel(clock, false)).toBe(clock);
});
test('physical fields convert to canonical kg/cm and reject ambiguous inches', () => {
  expect(metricBodyInput('180', '5', '11', true)).toEqual({ weight: '81.65', height: '180' });
  expect(metricBodyInput('70', '175', '', false)).toEqual({ weight: '70', height: '175' });
  expect(metricBodyInput('', '', '', true)).toEqual({ weight: '', height: '' });
  expect(metricBodyInput('abc', '5', '12', true)).toEqual({ weight: 'invalid', height: 'invalid' });
});
test('opening and saving unchanged imperial profile fields never rounds stored measurements', () => {
  const original = { weight: 83.123, height: 181 };
  const draft = bodyDraft(original.weight, original.height, true);
  expect(metricBodyInput(draft.weight, draft.height, draft.inches, true, original)).toEqual({ weight: '83.123', height: '181' });
});
test('exercise distance uses mi and yd only in presentation', () => {
  expect(metricDistance(1, 'km', true)).toBe(1.609344);
  expect(metricDistance(100, 'm', true)).toBe(91.44);
  expect(displayDistance(1.609344, 'km', true)).toBe(1);
  expect(displayDistance(100, 'm', false)).toBe(100);
});
