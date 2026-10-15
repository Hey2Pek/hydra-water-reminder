import { getBeverageById } from './beverageCatalog';
import type { BeverageLog, UserProfile } from '../store/useAppStore';
import { isValidDrinkAmount } from './fluid-intake';
export function beverageNutrition(id: string, amountMl: number) {
  const drink = getBeverageById(id);
  if (!drink || !isValidDrinkAmount(amountMl) || drink.category === 'alcohol')
    return { caffeineMg: null, freeSugarG: null };
  return {
    caffeineMg: Math.round(drink.caffeinePerServingMg * amountMl / drink.defaultServingMl),
    freeSugarG: drink.freeSugarGPer100Ml == null ? null
      : Math.round(drink.freeSugarGPer100Ml * amountMl / 100 * 10) / 10,
  };
}
// Values are snapshotted on save; do not assign today's estimates to old records.
export function summarizeDrinkNutrition(logs: readonly BeverageLog[], profile: Pick<UserProfile, 'age' | 'lifeStage'>) {
  let caffeineMg = 0, freeSugarG = 0, unknownCaffeine = 0, unknownSugar = 0;
  for (const log of logs) {
    if (getBeverageById(log.beverageId)?.category === 'alcohol') continue;
    if (log.nutritionVersion === 1 && typeof log.caffeineMg === 'number' && Number.isFinite(log.caffeineMg) && log.caffeineMg >= 0) caffeineMg += log.caffeineMg;
    else unknownCaffeine++;
    if (log.nutritionVersion === 1 && typeof log.freeSugarG === 'number' && Number.isFinite(log.freeSugarG) && log.freeSugarG >= 0) freeSugarG += log.freeSugarG;
    else unknownSugar++;
  }
  const adult = profile.age !== null && profile.age >= 18;
  const caffeineReferenceMg = adult ? (profile.lifeStage && profile.lifeStage !== 'standard' ? 200 : 400) : null;
  return { caffeineMg: Math.round(caffeineMg), freeSugarG: Math.round(freeSugarG * 10) / 10,
    unknownCaffeine, unknownSugar, caffeineReferenceMg,
    highCaffeine: caffeineReferenceMg !== null && caffeineMg >= caffeineReferenceMg,
    hasSugaryDrinks: freeSugarG > 0,
    highRecordedSugar: adult && freeSugarG >= 25,
  };
}
