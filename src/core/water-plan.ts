// A personal plain-water habit target, not a measured physiological requirement.
export const DEFAULT_WATER_GOAL_ML = 2000;
export interface WaterRecord {
  consumed?: number;
  intakeVersion?: number;
  trackingMode?: 'water';
  logs?: readonly { amount: number }[];
}
export function isValidWaterGoal(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value)
    && (value === 0 || (value >= 250 && value <= 10000));
}
export function recordedWaterMl(record: WaterRecord): number {
  // New records and pre-fluid legacy records already contain plain water only.
  if (record.trackingMode === 'water' || record.intakeVersion !== 1) {
    return Number.isFinite(record.consumed) ? Math.max(0, record.consumed ?? 0) : 0;
  }
  // Never infer plain water by subtracting drink estimates from an old total.
  return (record.logs ?? []).reduce((sum, log) => sum +
    (Number.isFinite(log.amount) && log.amount > 0 ? log.amount : 0), 0);
}
export function waterGoalForUpgrade(state: { waterHabitGoalMl?: number | null; manualFluidGoalMl?: number | null; dailyGoal?: number }): number {
  for (const goal of [state.waterHabitGoalMl, state.manualFluidGoalMl, state.dailyGoal]) {
    if (isValidWaterGoal(goal)) return goal;
  }
  return DEFAULT_WATER_GOAL_ML;
}
export function waterProgress(consumed: number, goal: number): number {
  return Number.isFinite(consumed) && goal > 0 && Number.isFinite(goal)
    ? Math.min(100, Math.max(0, consumed / goal * 100)) : 0;
}
