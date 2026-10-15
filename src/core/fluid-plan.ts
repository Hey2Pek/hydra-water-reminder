// EFSA 2010 total-water reference × 0.8. The food share is a product
// assumption, not measured intake; these are adjustable plans, not prescriptions.
export const FLUID_PLAN_VERSION = 2;
export type LifeStage = 'standard' | 'pregnant' | 'breastfeeding';
export interface PlanProfile { age: number | null; gender: string | null; lifeStage?: LifeStage }
export function referenceFluidGoal(profile: PlanProfile): number {
  const age = profile.age;
  if (age !== null && (!Number.isFinite(age) || age < 4)) return 0;
  if (age === null) return 2000; // Unconfigured state; onboarding supplies age.
  const male = profile.gender === 'male';
  const female = profile.gender === 'female';
  let total = age < 9 ? 1600 : age < 14 ? (male ? 2100 : female ? 1900 : 2000)
    : male ? 2500 : female ? 2000 : 2250;
  // A younger pregnant/breastfeeding user needs an individually set plan.
  if (profile.lifeStage && profile.lifeStage !== 'standard') {
    if (age < 18) return 0;
    total = 2000 + (profile.lifeStage === 'pregnant' ? 300 : 700);
  }
  return Math.round(total * 0.8 / 50) * 50;
}
// 0 means tracking-only. Bounds validate input, NOT medical safe intake limits.
export function isValidFluidPlan(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value)
    && (value === 0 || (value >= 250 && value <= 10000));
}
export function resolveFluidGoal(profile: PlanProfile, manual: number | null): number {
  return manual !== null && isValidFluidPlan(manual) ? manual : referenceFluidGoal(profile);
}
export function planProgress(consumed: number, goal: number): number {
  return Number.isFinite(consumed) && Number.isFinite(goal) && goal > 0
    ? Math.min(100, Math.max(0, consumed / goal * 100)) : 0;
}
