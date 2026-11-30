import { isValidDrinkAmount } from './fluid-intake';
import { MAX_EXERCISE_ADDITION_PER_DAY_ML } from './exercise-water-plan';

export interface ExternalWaterEntry {
  id: string;
  epoch: string;
  amount: number;
  timestamp: number;
  goal: number;
  source: 'widget' | 'notification';
}

export function newWaterDataEpoch(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function isExternalWaterEntry(value: unknown, now = Date.now()): value is ExternalWaterEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<ExternalWaterEntry>;
  return typeof entry.id === 'string' && entry.id.length > 0 && entry.id.length <= 300
    && typeof entry.epoch === 'string' && entry.epoch.length > 0 && isValidDrinkAmount(entry.amount)
    && typeof entry.timestamp === 'number' && Number.isFinite(entry.timestamp) && entry.timestamp > 0 && entry.timestamp <= now + 60_000
    && typeof entry.goal === 'number' && Number.isFinite(entry.goal) && entry.goal >= 0
    && entry.goal <= 10000 + MAX_EXERCISE_ADDITION_PER_DAY_ML
    && (entry.source === 'widget' || entry.source === 'notification');
}
