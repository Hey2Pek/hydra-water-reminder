import { getBeverageById } from './beverageCatalog';

/** Recorded drink volume, not measured retained water or total dietary water. */
export interface FluidBeverage {
  beverageId: string;
  amountMl?: number;
}

// Input sanity limit per entry, NOT a recommended serving or safe drinking rate.
export const MAX_DRINK_ENTRY_ML = 5000;
export function isValidDrinkAmount(amount: unknown): amount is number {
  return typeof amount === 'number' && Number.isFinite(amount)
    && amount >= 1 && amount <= MAX_DRINK_ENTRY_ML;
}

export function parseDrinkAmount(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(trimmed)) return null;
  const amount = Number(trimmed.replace(',', '.'));
  return isValidDrinkAmount(amount) ? amount : null;
}

export function creditedBeverageMl(log: FluidBeverage): number {
  const beverage = getBeverageById(log.beverageId);
  return beverage && beverage.category !== 'alcohol' && isValidDrinkAmount(log.amountMl)
    ? log.amountMl : 0;
}

export function summarizeBeverages(logs: readonly FluidBeverage[]) {
  return logs.reduce((summary, log) => {
    summary.creditedMl += creditedBeverageMl(log);
    if (!isValidDrinkAmount(log.amountMl)) summary.unknownCount++;
    else if (getBeverageById(log.beverageId)?.category === 'alcohol') summary.alcoholMl += log.amountMl;
    return summary;
  }, { creditedMl: 0, alcoholMl: 0, unknownCount: 0 });
}
