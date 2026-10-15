import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { zustandStorage } from '../db/storage';
import { english } from './translations';
import { interpolate, resolveLanguage, type Language, type LanguagePreference } from './language';
export type { Language, LanguagePreference } from './language';

function deviceLanguage(): string {
  try { return getLocales()[0]?.languageCode ?? 'en'; } catch { return 'en'; }
}
interface LanguageState {
  preference: LanguagePreference;
  deviceLanguage: string;
  hydrated: boolean;
  setPreference: (preference: LanguagePreference) => void;
  refreshDeviceLanguage: () => void;
}
export const useLanguageStore = create<LanguageState>()(persist((set) => ({
  preference: 'system',
  deviceLanguage: deviceLanguage(),
  hydrated: false,
  setPreference: (preference) => set({ preference }),
  refreshDeviceLanguage: () => set({ deviceLanguage: deviceLanguage() }),
}), {
  name: 'hydra-language',
  storage: createJSONStorage(() => zustandStorage),
  partialize: ({ preference }) => ({ preference }),
  merge: (persisted, current) => {
    const value = (persisted as { preference?: unknown } | undefined)?.preference;
    return { ...current, preference: value === 'tr' || value === 'en' ? value : 'system' };
  },
  onRehydrateStorage: () => () => {
    // The callback may also run on storage failure: do not leave startup blocked.
    queueMicrotask(() => useLanguageStore.setState({ hydrated: true }));
  },
}));

export function getLanguage(): Language {
  const state = useLanguageStore.getState();
  return resolveLanguage(state.preference, state.deviceLanguage);
}
export function getLocale(): string { return getLanguage() === 'tr' ? 'tr-TR' : 'en-US'; }
export function useLanguage(): Language {
  return useLanguageStore((state) => resolveLanguage(state.preference, state.deviceLanguage));
}
export function useTranslation() {
  const language = useLanguage();
  const translate = useCallback((source: string | null | undefined, params?: Record<string, string | number>) =>
    translateInLanguage(language, source, params), [language]);
  return { t: translate, language, locale: language === 'tr' ? 'tr-TR' : 'en-US' };
}
export function useDeviceLanguageSync() {
  useEffect(() => {
    const refresh = useLanguageStore.getState().refreshDeviceLanguage;
    refresh();
    const listener = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => listener.remove();
  }, []);
}

// Source-language keys keep historic records readable without modifying stored data.
// User-provided names and city names are never passed through this dictionary.
export function t(source: string | null | undefined, params?: Record<string, string | number>): string {
  return translateInLanguage(getLanguage(), source, params);
}
function translateInLanguage(language: Language, source: string | null | undefined, params?: Record<string, string | number>): string {
  if (!source) return '';
  const key = source.trim().replace(/\s+/g, ' ');
  const translated = language === 'en' ? english[key] ?? source : source;
  const leading = source.match(/^\s*/)?.[0] ?? '';
  const trailing = source.match(/\s*$/)?.[0] ?? '';
  return interpolate(translated === source ? source : leading + translated + trailing, params);
}
