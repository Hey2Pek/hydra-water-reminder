import { weatherAdvice } from './weather/weather-advice';
import type { ExerciseIntensity } from './ai/exercise-hydration-engine';

export interface ExerciseAdviceInput {
  durationMinutes: number;
  intensity?: ExerciseIntensity;
  temperature?: number | null;
  humidity?: number | null;
  apparentTemperature?: number | null;
  weatherUpdatedAt?: number | null;
  now?: number;
}
// Product guidance categories, not sweat-loss measurements or clinical cutoffs.
// NATA: individual plans account for duration/intensity/environment and avoid overdrinking.
export function exerciseWaterAdvice(input: ExerciseAdviceInput): string {
  const weather = weatherAdvice(input.temperature ?? null, input.humidity ?? null,
    input.apparentTemperature ?? null, input.weatherUpdatedAt ?? null, input.now);
  if (weather === 'hot' || weather === 'hot-humid')
    return 'Sıcakta serinleme molaları verin; suyu erişilebilir tutun. Kendinizi fazla içmeye zorlamayın.';
  if (input.durationMinutes >= 60)
    return 'Uzun egzersizde su ve elektrolit planı kişiye özeldir. Susama ve terleme durumunuzu izleyin; fazla içmeye zorlamayın.';
  if (input.intensity === 'vigorous' || input.intensity === 'very_vigorous')
    return 'Yoğun egzersizden sonra suya erişiminizi koruyun; ihtiyacınıza göre küçük yudumlar alın.';
  return 'Su molası verin; susadıkça için. Hedefinizi tamamlamak için kendinizi zorlamayın.';
}
