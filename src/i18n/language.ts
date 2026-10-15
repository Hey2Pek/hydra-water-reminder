export type Language = 'tr' | 'en';
export type LanguagePreference = 'system' | Language;

export function resolveLanguage(preference: LanguagePreference, deviceLanguage?: string | null): Language {
  if (preference === 'tr' || preference === 'en') return preference;
  return deviceLanguage?.toLowerCase().split(/[-_]/)[0] === 'tr' ? 'tr' : 'en';
}

export function interpolate(message: string, params: Record<string, string | number> = {}): string {
  return message.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match);
}
