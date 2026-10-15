let mockDeviceLanguage = 'tr';
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: mockDeviceLanguage }] }));
jest.mock('../src/db/storage', () => {
  const values = new Map<string, string>();
  return { zustandStorage: {
    getItem: jest.fn(async (key: string) => values.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }),
    removeItem: jest.fn(async (key: string) => { values.delete(key); }),
  } };
});
import { getLanguage, getLocale, t, useLanguageStore } from '../src/i18n';
import { zustandStorage } from '../src/db/storage';

beforeEach(async () => {
  await useLanguageStore.persist.clearStorage();
  mockDeviceLanguage = 'tr';
  useLanguageStore.setState({ preference: 'system' });
  useLanguageStore.getState().refreshDeviceLanguage();
});

it('defaults to device language and responds to device changes in system mode', () => {
  expect(getLanguage()).toBe('tr');
  expect(t('Ayarlar')).toBe('Ayarlar');
  mockDeviceLanguage = 'de';
  useLanguageStore.getState().refreshDeviceLanguage();
  expect(getLanguage()).toBe('en');
  expect(t('Ayarlar')).toBe('Settings');
  expect(getLocale()).toBe('en-US');
});
it('persists the explicit choice and ignores device changes until system is selected', async () => {
  useLanguageStore.getState().setPreference('en');
  useLanguageStore.setState({ preference: 'system' });
  // Simulate a saved preference from the previous app launch.
  await zustandStorage.setItem('hydra-language', JSON.stringify({ state: { preference: 'en' }, version: 0 }));
  await useLanguageStore.persist.rehydrate();
  expect(getLanguage()).toBe('en');
  expect(useLanguageStore.getState().hydrated).toBe(true);
  useLanguageStore.getState().setPreference('tr');
  mockDeviceLanguage = 'en';
  useLanguageStore.getState().refreshDeviceLanguage();
  expect(getLanguage()).toBe('tr');
  useLanguageStore.getState().setPreference('system');
  expect(getLanguage()).toBe('en');
});
it('keeps interpolated messages and unknown names intact', () => {
  useLanguageStore.getState().setPreference('en');
  expect(t('{0} dk', { 0: 30 })).toBe('30 min');
  expect(t('İstanbul')).toBe('İstanbul');
  expect(t('  Egzersiz: +')).toBe('  Exercise: +');
  expect(t(' · hedef değişmedi')).toBe(' · target unchanged');
});
it('translates the city label and the dedicated language screen in both languages', () => {
  useLanguageStore.getState().setPreference('en');
  expect(t('Şehir')).toBe('City');
  expect(t('Algılanan Şehir')).toBe('City');
  expect(t('Uygulama Dili')).toBe('App language');
  expect(t('DİL SEÇİN')).toBe('CHOOSE A LANGUAGE');
  useLanguageStore.getState().setPreference('tr');
  expect(t('Şehir')).toBe('Şehir');
  expect(t('Uygulama Dili')).toBe('Uygulama Dili');
});
it('recovers a malformed saved preference to device-language mode', async () => {
  await zustandStorage.setItem('hydra-language', JSON.stringify({ state: { preference: 'invalid' }, version: 0 }));
  await useLanguageStore.persist.rehydrate();
  expect(useLanguageStore.getState().preference).toBe('system');
  expect(getLanguage()).toBe('tr');
});

it('does not block startup when saved language data is unreadable', async () => {
  await zustandStorage.setItem('hydra-language', 'invalid JSON');
  await useLanguageStore.persist.rehydrate();
  await Promise.resolve();
  expect(useLanguageStore.getState().hydrated).toBe(true);
  expect(getLanguage()).toBe('tr');
});
