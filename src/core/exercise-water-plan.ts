import type { UserProfile } from '../store/useAppStore';

export const EXERCISE_WATER_PLAN_VERSION = 1;
export const MAX_EXERCISE_ADDITION_PER_DAY_ML = 1000;
const MAX_PER_SESSION_ML = 500;

type Profile = Pick<UserProfile, 'age' | 'lifeStage' | 'hasFever' | 'wakeUpTime' | 'bedTime'>;
type Addition = { waterGoalAdditionMl?: number; waterGoalAdditionVersion?: number };

export function canEstimateExerciseWater(profile: Profile): boolean {
  return typeof profile.age === 'number' && Number.isFinite(profile.age)
    && profile.age >= 18 && profile.age <= 120 && !profile.hasFever
    && (!profile.lifeStage || profile.lifeStage === 'standard');
}

export function exerciseGoalAddition(logs: readonly Addition[]): number {
  return Math.min(MAX_EXERCISE_ADDITION_PER_DAY_ML, logs.reduce((sum, log) => {
    const amount = log.waterGoalAdditionMl;
    return sum + (log.waterGoalAdditionVersion === EXERCISE_WATER_PLAN_VERSION
      && typeof amount === 'number' && Number.isInteger(amount) && amount > 0 && amount % 50 === 0
      && amount <= MAX_PER_SESSION_ML ? amount : 0);
  }, 0));
}

function wakingHours(profile: Profile): number {
  const minutes = (time: string) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? '')) return NaN;
    const [h, m] = time.split(':').map(Number); return h * 60 + m;
  };
  const wake = minutes(profile.wakeUpTime), bed = minutes(profile.bedTime);
  const hours = ((bed - wake + 1440) % 1440) / 60;
  // Do not compress a daily habit target into a short waking window.
  return Number.isFinite(hours) && hours > 0 ? Math.max(16, hours) : 16;
}

/**
 * Optional consumer planning heuristic, NOT a sweat-loss/replacement formula.
 * NATA supports individualisation, not a universal MET-to-water equation:
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC5634236/
 * The 200–600 ml/h planning band, MET interpolation, 20–120 minute scope,
 * rounding and caps below are conservative PRODUCT choices, not validated
 * clinical thresholds or universal safe drinking limits. No BMI, subjective
 * sweating or unconfirmed outdoor-weather multiplier is used.
 */
export function estimateExerciseGoalAddition(input: {
  durationMinutes: number; metValue: number; profile: Profile; baseGoalMl: number;
  existingAdditionMl?: number;
}): number {
  const { durationMinutes, metValue, profile, baseGoalMl } = input;
  if (!canEstimateExerciseWater(profile) || !Number.isFinite(baseGoalMl) || baseGoalMl <= 0
    || !Number.isFinite(durationMinutes) || durationMinutes < 20 || durationMinutes > 120
    || !Number.isFinite(metValue) || metValue < 3 || metValue > 25) return 0;
  const planningRate = Math.min(600, 200 + (metValue - 2) * 40);
  // Only suggest the incremental portion above the baseline time allocation.
  // Logged water remains credited once in consumed; do not subtract it again.
  const baselineRate = baseGoalMl / wakingHours(profile);
  const increment = Math.max(0, (planningRate - baselineRate) * durationMinutes / 60);
  const existing = input.existingAdditionMl === undefined ? 0 : Number.isFinite(input.existingAdditionMl)
    ? Math.max(0, input.existingAdditionMl ?? 0) : MAX_EXERCISE_ADDITION_PER_DAY_ML;
  const available = Math.max(0, MAX_EXERCISE_ADDITION_PER_DAY_ML - existing);
  return Math.min(MAX_PER_SESSION_ML, Math.floor(available / 50) * 50, Math.round(increment / 50) * 50);
}
