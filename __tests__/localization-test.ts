import { interpolate, resolveLanguage } from '../src/i18n/language';
import { english } from '../src/i18n/translations';
import { BEVERAGE_CATALOG, EXERCISE_PRESETS } from '../src/core/beverageCatalog';

describe('Hydra language selection', () => {
  test.each(['tr', 'tr-TR', 'tr-CY', 'TR_tr'])('uses Turkish for %s devices', (locale) => {
    expect(resolveLanguage('system', locale)).toBe('tr');
  });
  test.each(['en', 'en-US', 'de-DE', 'ar-SA', 'fr', '', null, undefined])('uses English for other device languages: %s', (locale) => {
    expect(resolveLanguage('system', locale)).toBe('en');
  });
  it('keeps a manual choice independent of the device language', () => {
    expect(resolveLanguage('en', 'tr')).toBe('en');
    expect(resolveLanguage('tr', 'de')).toBe('tr');
  });
  it('interpolates zero, repeated parameters and Turkish characters safely', () => {
    expect(interpolate('{count} ml — {city} — {count}', { count: 0, city: 'İstanbul' })).toBe('0 ml — İstanbul — 0');
    expect(interpolate('{missing}', {})).toBe('{missing}');
  });
  it('keeps every English translation’s parameters aligned with the source', () => {
    const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();
    for (const [source, translated] of Object.entries(english)) {
      expect(translated.trim().length).toBeGreaterThan(0);
      expect({ source, parameters: placeholders(translated) }).toEqual({ source, parameters: placeholders(source) });
    }
  });
  it('covers every drink and exercise name and description', () => {
    for (const item of [...BEVERAGE_CATALOG, ...EXERCISE_PRESETS]) {
      if (!['Espresso', 'Matcha', 'Yoga / Pilates'].includes(item.name)) expect(english[item.name]).toBeDefined();
      expect(english[item.description]).toBeDefined();
    }
  });
});
