import { useAppStore } from '../store/useAppStore';
import { useTranslation } from '../i18n';
import { resolveUnits, waterLabel, waterValue, clockLabel, displayNumber, KG_PER_LB, CM_PER_INCH } from '../core/units';

export function useUnits() {
  const preferences = useAppStore(s => s.unitPreferences);
  const region = useAppStore(s => s.regionalSettings);
  const { language } = useTranslation();
  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  const units = resolveUnits(preferences, region);
  return { ...units, locale, waterUnit: units.water === 'ml' ? 'ml' : 'US fl oz',
    waterText: (ml: number) => waterLabel(ml, units, locale),
    waterNumber: (ml: number) => displayNumber(waterValue(ml, units.water), locale, units.water === 'ml' ? 2 : 1),
    clockText: (raw: string) => clockLabel(raw, units.hour12),
    weightText: (kg: number) => displayNumber(units.body === 'imperial' ? kg / KG_PER_LB : kg, locale, 1) + (units.body === 'imperial' ? ' lb' : ' kg'),
    heightText: (cm: number) => units.body === 'imperial' ? `${Math.floor(Math.round(cm / CM_PER_INCH) / 12)} ft ${Math.round(cm / CM_PER_INCH) % 12} in` : `${cm} cm`,
    dateTime: (timestamp: number) => { const date = new Date(timestamp); return clockLabel(`${date.getHours()}:${date.getMinutes()}`, units.hour12); },
    temperatureText: (celsius: number) => displayNumber(units.temperature === 'fahrenheit' ? celsius * 9 / 5 + 32 : celsius, locale, 0) + (units.temperature === 'fahrenheit' ? '°F' : '°C'),
  };
}
