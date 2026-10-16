import type { UserProfile } from '../store/useAppStore';

// Restored product heuristic, NOT a validated plain-water requirement formula.
// Other drinks/food still supply water even though Hydra only records plain water.
// Do not extrapolate the adult heuristic to children or pregnancy/lactation.
export function estimateWaterBaseline(profile: UserProfile): number {
  if (profile.age === null || !Number.isFinite(profile.age) || profile.age < 18
    || (profile.lifeStage && profile.lifeStage !== 'standard')) return 0;
  const floor = profile.gender === 'female' ? 1700 : profile.gender === 'male' ? 2000 : 1500;
  if (!profile.weight || !Number.isFinite(profile.weight) || profile.weight <= 0) {
    return profile.gender === 'female' ? 1700 : profile.gender === 'male' ? 2000 : 1850;
  }
  return Math.round(Math.min(3500, Math.max(floor, profile.weight * 30)) / 50) * 50;
}

export function activityWaterAllowance(profile: UserProfile): number {
  return ({ sedentary: 0, light: 100, moderate: 200, active: 300, very_active: 450 })[profile.activityLevel] ?? 0;
}

export function estimatePersonalWaterGoal(profile: UserProfile): number {
  const baseline = estimateWaterBaseline(profile);
  return baseline > 0 ? baseline + activityWaterAllowance(profile) : 0;
}
