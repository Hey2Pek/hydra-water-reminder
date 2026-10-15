export const WEATHER_FRESH_MS = 3 * 60 * 60 * 1000;
export type WeatherAdvice = 'unavailable' | 'stale' | 'hot-humid' | 'hot' | 'warm' | 'neutral';
// UI triggers, not validated heat-illness thresholds or a sweat-loss equation.
export function weatherAdvice(temperature: number | null, humidity: number | null,
  apparent: number | null, updatedAt: number | null, now = Date.now()): WeatherAdvice {
  if (temperature === null || humidity === null || !Number.isFinite(temperature)
    || !Number.isFinite(humidity) || humidity < 0 || humidity > 100) return 'unavailable';
  if (updatedAt === null || !Number.isFinite(updatedAt) || now - updatedAt > WEATHER_FRESH_MS
    || updatedAt > now + 60000) return 'stale';
  const felt = apparent !== null && Number.isFinite(apparent) ? apparent : temperature;
  if (temperature >= 27 && humidity >= 70) return 'hot-humid';
  if (Math.max(temperature, felt) >= 32) return 'hot';
  if (Math.max(temperature, felt) >= 27) return 'warm';
  return 'neutral';
}
export const WEATHER_ADVICE_TEXT: Record<WeatherAdvice, string> = {
  unavailable: 'Hava bilgisi yok. Sıcaklık ve nemden kişisel sıvı kaybı ölçülmez.',
  stale: 'Hava bilgisi eski olabilir. Yenileyin; bu veriden ek su miktarı hesaplanmaz.',
  'hot-humid': 'Sıcak ve nemli havada terin buharlaşması zorlaşabilir. Serin yerde mola verin ve sıvıya erişiminizi koruyun.',
  hot: 'Sıcakta terleme ve sıvı kaybı artabilir. Serin yerde mola verin ve sıvıya erişiminizi koruyun.',
  warm: 'Hareket ve dışarıda geçirilen süre sıvı ihtiyacını değiştirebilir. Bu hava verisi kişisel maruziyetinizi ölçmez.',
  neutral: 'Hava bilgisi bilgilendirme amaçlıdır; kişisel sıvı ihtiyacını veya hidrasyon durumunu ölçmez.',
};
