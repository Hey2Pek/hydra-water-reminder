export type ExerciseIntensity = 'light' | 'moderate' | 'vigorous' | 'very_vigorous';
export type ExerciseDistanceUnit = 'km' | 'm';
export type ExerciseSweatLevel = 'low' | 'moderate' | 'heavy';

export const EXERCISE_CALCULATION_VERSION = 3;

export interface ExerciseHydrationInput {
  exerciseId: string;
  durationMinutes: number;
  weightKg?: number | null;
  heightCm?: number | null;
  sweatLevel?: ExerciseSweatLevel | null;
  distance?: number | null;
  distanceUnit?: ExerciseDistanceUnit;
  manualIntensity?: ExerciseIntensity;
}

export interface ExerciseCalculationBreakdown {
  weightKg: number;
  heightCm: number | null;
  metValue: number;
  rateMlPerKgHour: number;
  morphologyFactor: number;
  sweatFactor: number;
  uncappedMl: number;
  capMl: number;
  usedReferenceWeight: boolean;
}

export interface ExerciseHydrationResult {
  waterCompensationMl: number;
  intensity: ExerciseIntensity;
  metValue: number;
  distanceKm: number | null;
  averageSpeedKmh: number | null;
  paceSecondsPerKm: number | null;
  paceSecondsPer100m: number | null;
  isDistanceBased: boolean;
  isCapped: boolean;
  calculationVersion: number;
  breakdown: ExerciseCalculationBreakdown;
}

interface SpeedBand {
  belowKmh: number;
  met: number;
}

// 2024 Adult Compendium hiz araliklarinin urun icin sadelestirilmis hali.
// Degerler tek bir yerde tutulur; bilimsel kalibrasyon degisirse ekran kodu degismez.
const SPEED_MET_BANDS: Partial<Record<string, SpeedBand[]>> = {
  walking: [
    { belowKmh: 3.2, met: 2.3 },
    { belowKmh: 4.0, met: 3.0 },
    { belowKmh: 4.8, met: 3.5 },
    { belowKmh: 5.6, met: 3.8 },
    { belowKmh: 6.4, met: 4.8 },
    { belowKmh: 7.2, met: 5.8 },
    { belowKmh: 8.0, met: 6.8 },
    { belowKmh: Number.POSITIVE_INFINITY, met: 8.3 },
  ],
  running: [
    { belowKmh: 6.0, met: 3.3 },
    { belowKmh: 6.9, met: 6.5 },
    { belowKmh: 7.8, met: 7.8 },
    { belowKmh: 8.5, met: 8.5 },
    { belowKmh: 9.4, met: 9.0 },
    { belowKmh: 10.2, met: 9.3 },
    { belowKmh: 11.0, met: 10.5 },
    { belowKmh: 11.7, met: 11.0 },
    { belowKmh: 12.5, met: 11.8 },
    { belowKmh: 13.8, met: 12.0 },
    { belowKmh: Number.POSITIVE_INFINITY, met: 12.5 },
  ],
  cycling: [
    { belowKmh: 9.0, met: 3.5 },
    { belowKmh: 15.5, met: 5.8 },
    { belowKmh: 19.2, met: 6.8 },
    { belowKmh: 22.4, met: 8.0 },
    { belowKmh: 25.6, met: 10.0 },
    { belowKmh: 32.0, met: 12.0 },
    { belowKmh: Number.POSITIVE_INFINITY, met: 16.8 },
  ],
  swimming: [
    { belowKmh: 1.5, met: 4.8 },
    { belowKmh: 2.5, met: 5.8 },
    { belowKmh: 3.0, met: 8.0 },
    { belowKmh: 4.95, met: 10.5 },
    { belowKmh: Number.POSITIVE_INFINITY, met: 14.5 },
  ],
};

const GENERIC_INTENSITY_MET: Record<ExerciseIntensity, number> = {
  light: 2.5,
  moderate: 5.0,
  vigorous: 7.5,
  very_vigorous: 10.0,
};

// Mesafe girilmediginde ayni yogunluk etiketi her sporda ayni enerji
// maliyetini ifade etmez. Degerler 2024 Adult Compendium aktivite
// tanimlarinin tuketici arayuzu icin sadelestirilmis karsiliklaridir.
const ACTIVITY_INTENSITY_MET: Partial<
  Record<string, Record<ExerciseIntensity, number>>
> = {
  walking: { light: 2.8, moderate: 3.8, vigorous: 5.5, very_vigorous: 7.0 },
  running: { light: 6.5, moderate: 7.5, vigorous: 10.5, very_vigorous: 12.0 },
  cycling: { light: 4.3, moderate: 7.0, vigorous: 9.0, very_vigorous: 12.0 },
  swimming: { light: 4.8, moderate: 5.8, vigorous: 9.8, very_vigorous: 10.5 },
  gym: { light: 2.8, moderate: 3.8, vigorous: 6.0, very_vigorous: 7.5 },
  yoga: { light: 2.3, moderate: 2.7, vigorous: 4.0, very_vigorous: 8.0 },
  team_sport: { light: 4.0, moderate: 7.0, vigorous: 9.5, very_vigorous: 11.0 },
  other_exercise: GENERIC_INTENSITY_MET,
};

const DEFAULT_INTENSITY_BY_EXERCISE: Record<string, ExerciseIntensity> = {
  walking: 'moderate',
  running: 'vigorous',
  cycling: 'moderate',
  swimming: 'moderate',
  gym: 'moderate',
  yoga: 'light',
  team_sport: 'vigorous',
  other_exercise: 'moderate',
};

const SWEAT_FACTORS: Record<ExerciseSweatLevel, number> = {
  low: 0.85,
  moderate: 1,
  heavy: 1.15,
};

const MAX_REASONABLE_SPEED_KMH: Partial<Record<string, number>> = {
  walking: 20,
  running: 45,
  cycling: 100,
  swimming: 12,
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

const round = (value: number, digits = 2): number => {
  const multiplier = 10 ** digits;
  return Math.round(value * multiplier) / multiplier;
};

const toDistanceKm = (
  distance: number,
  unit: ExerciseDistanceUnit = 'km'
): number => unit === 'm' ? distance / 1000 : distance;

export function getDefaultExerciseIntensity(exerciseId: string): ExerciseIntensity {
  return DEFAULT_INTENSITY_BY_EXERCISE[exerciseId] ?? 'moderate';
}

export function getExerciseDistanceError(input: Pick<
  ExerciseHydrationInput,
  'exerciseId' | 'durationMinutes' | 'distance' | 'distanceUnit'
>): string | null {
  if (input.distance === null || input.distance === undefined) return null;
  if (!Number.isFinite(input.distance) || input.distance <= 0) {
    return 'Mesafe sıfırdan büyük olmalı.';
  }
  if (!Number.isFinite(input.durationMinutes) || input.durationMinutes <= 0) {
    return 'Önce geçerli bir süre seçin.';
  }

  const distanceKm = toDistanceKm(input.distance, input.distanceUnit);
  const speedKmh = distanceKm / (input.durationMinutes / 60);
  const maximum = MAX_REASONABLE_SPEED_KMH[input.exerciseId];
  if (maximum && speedKmh > maximum) {
    return 'Mesafe ve süre birlikte gerçekçi görünmüyor.';
  }
  return null;
}

export function calculateMorphologyFactor(
  weightKg: number,
  heightCm?: number | null
): number {
  if (
    !Number.isFinite(weightKg)
    || weightKg <= 0
    || !heightCm
    || !Number.isFinite(heightCm)
    || heightCm < 120
    || heightCm > 230
  ) {
    return 1;
  }

  const bodySurfaceAreaM2 = Math.sqrt((heightCm * weightKg) / 3600);
  const surfaceAreaToMassCm2PerKg = (bodySurfaceAreaM2 * 10_000) / weightKg;
  return round(clamp(250 / surfaceAreaToMassCm2PerKg, 0.9, 1.1), 3);
}

export function getIntensityLabel(intensity: ExerciseIntensity): string {
  switch (intensity) {
    case 'light': return 'Hafif';
    case 'moderate': return 'Orta';
    case 'vigorous': return 'Yoğun';
    case 'very_vigorous': return 'Çok yoğun';
  }
}

function intensityFromMet(met: number): ExerciseIntensity {
  if (met < 3) return 'light';
  if (met < 6) return 'moderate';
  if (met < 9) return 'vigorous';
  return 'very_vigorous';
}

function metFromSpeed(exerciseId: string, speedKmh: number): number | null {
  const bands = SPEED_MET_BANDS[exerciseId];
  if (!bands) return null;
  return bands.find((band) => speedKmh < band.belowKmh)?.met ?? null;
}

export function calculateExerciseHydration(
  input: ExerciseHydrationInput
): ExerciseHydrationResult {
  const durationMinutes = clamp(
    Number.isFinite(input.durationMinutes) ? input.durationMinutes : 0,
    0,
    480
  );
  const durationHours = durationMinutes / 60;
  const hasValidWeight = Boolean(
    input.weightKg
    && Number.isFinite(input.weightKg)
    && input.weightKg >= 30
    && input.weightKg <= 300
  );
  const weightKg = hasValidWeight ? input.weightKg as number : 70;
  const heightCm = input.heightCm && Number.isFinite(input.heightCm)
    ? input.heightCm
    : null;
  const distanceError = getExerciseDistanceError(input);
  const hasDistance = input.distance !== null
    && input.distance !== undefined
    && distanceError === null
    && Boolean(SPEED_MET_BANDS[input.exerciseId]);
  const distanceKm = hasDistance
    ? toDistanceKm(input.distance as number, input.distanceUnit)
    : null;
  const averageSpeedKmh = distanceKm !== null && durationHours > 0
    ? distanceKm / durationHours
    : null;

  const fallbackIntensity = input.manualIntensity
    ?? getDefaultExerciseIntensity(input.exerciseId);
  const speedMet = averageSpeedKmh === null
    ? null
    : metFromSpeed(input.exerciseId, averageSpeedKmh);
  const activityIntensityMet = ACTIVITY_INTENSITY_MET[input.exerciseId]
    ?? GENERIC_INTENSITY_MET;
  const metValue = speedMet ?? activityIntensityMet[fallbackIntensity];
  const intensity = speedMet === null ? fallbackIntensity : intensityFromMet(metValue);

  // MET enerji harcamasini temsil eder; bu donusum tuketici urunu icin temkinli
  // bir tahmindir, dogrudan klinik terleme olcumu degildir.
  const rateMlPerKgHour = round(clamp(2 + ((metValue - 3) * 2) / 3, 2, 8), 2);
  const morphologyFactor = calculateMorphologyFactor(weightKg, heightCm);
  const sweatFactor = SWEAT_FACTORS[input.sweatLevel ?? 'moderate'];
  const uncappedMl = weightKg
    * durationHours
    * rateMlPerKgHour
    * morphologyFactor
    * sweatFactor;
  const capMl = 800 * durationHours;
  const cappedMl = Math.min(uncappedMl, capMl);
  const waterCompensationMl = durationMinutes <= 0
    ? 0
    : Math.max(0, Math.round(cappedMl / 10) * 10);
  const paceSecondsPerKm = distanceKm && durationMinutes > 0
    ? (durationMinutes * 60) / distanceKm
    : null;

  return {
    waterCompensationMl,
    intensity,
    metValue: round(metValue, 1),
    distanceKm: distanceKm === null ? null : round(distanceKm, 3),
    averageSpeedKmh: averageSpeedKmh === null ? null : round(averageSpeedKmh, 1),
    paceSecondsPerKm: paceSecondsPerKm === null ? null : Math.round(paceSecondsPerKm),
    paceSecondsPer100m: input.exerciseId === 'swimming' && paceSecondsPerKm !== null
      ? Math.round(paceSecondsPerKm / 10)
      : null,
    isDistanceBased: speedMet !== null,
    isCapped: uncappedMl > capMl,
    calculationVersion: EXERCISE_CALCULATION_VERSION,
    breakdown: {
      weightKg,
      heightCm,
      metValue: round(metValue, 1),
      rateMlPerKgHour,
      morphologyFactor,
      sweatFactor,
      uncappedMl: Math.round(uncappedMl),
      capMl: Math.round(capMl),
      usedReferenceWeight: !hasValidWeight,
    },
  };
}
