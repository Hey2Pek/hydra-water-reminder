import {
  calculateExerciseHydration,
  calculateMorphologyFactor,
  getExerciseDistanceError,
} from '../src/core/ai/exercise-hydration-engine';

const baseInput = {
  exerciseId: 'running',
  durationMinutes: 30,
  weightKg: 83,
  heightCm: 180,
  sweatLevel: 'moderate' as const,
  distanceUnit: 'km' as const,
};

describe('ExerciseHydrationEngine', () => {
  it('gives a higher estimate to 4 km than 2 km in the same running time', () => {
    const slow = calculateExerciseHydration({ ...baseInput, distance: 2 });
    const fast = calculateExerciseHydration({ ...baseInput, distance: 4 });

    expect(slow.averageSpeedKmh).toBe(4);
    expect(fast.averageSpeedKmh).toBe(8);
    expect(fast.metValue).toBeGreaterThan(slow.metValue);
    expect(fast.waterCompensationMl).toBeGreaterThan(slow.waterCompensationMl);
  });

  it('applies only a limited morphology difference at the same weight', () => {
    const compact = calculateMorphologyFactor(90, 170);
    const tall = calculateMorphologyFactor(90, 190);

    expect(compact).toBeGreaterThan(tall);
    expect(compact).toBeLessThanOrEqual(1.1);
    expect(tall).toBeGreaterThanOrEqual(0.9);
  });

  it('increases the estimate with the saved sweat tendency', () => {
    const low = calculateExerciseHydration({ ...baseInput, distance: 4, sweatLevel: 'low' });
    const moderate = calculateExerciseHydration({ ...baseInput, distance: 4, sweatLevel: 'moderate' });
    const heavy = calculateExerciseHydration({ ...baseInput, distance: 4, sweatLevel: 'heavy' });

    expect(moderate.waterCompensationMl).toBeGreaterThan(low.waterCompensationMl);
    expect(heavy.waterCompensationMl).toBeGreaterThan(moderate.waterCompensationMl);
  });

  it('uses a neutral morphology factor when height is missing', () => {
    const result = calculateExerciseHydration({ ...baseInput, heightCm: null, distance: 4 });

    expect(result.breakdown.morphologyFactor).toBe(1);
  });

  it('falls back to selected intensity when distance is omitted', () => {
    const result = calculateExerciseHydration({
      ...baseInput,
      distance: null,
      manualIntensity: 'light',
    });

    expect(result.isDistanceBased).toBe(false);
    expect(result.intensity).toBe('light');
    expect(result.waterCompensationMl).toBeGreaterThan(0);
  });

  it('uses activity-specific MET values for vigorous walking and running', () => {
    const vigorousWalking = calculateExerciseHydration({
      ...baseInput,
      exerciseId: 'walking',
      distance: null,
      manualIntensity: 'vigorous',
    });
    const vigorousRunning = calculateExerciseHydration({
      ...baseInput,
      exerciseId: 'running',
      distance: null,
      manualIntensity: 'vigorous',
    });

    expect(vigorousWalking.metValue).toBe(5.5);
    expect(vigorousRunning.metValue).toBe(10.5);
    expect(vigorousWalking.waterCompensationMl).toBe(160);
    expect(vigorousRunning.waterCompensationMl).toBe(300);
    expect(vigorousRunning.waterCompensationMl)
      .toBeGreaterThan(vigorousWalking.waterCompensationMl);
  });

  it.each([
    'walking',
    'running',
    'cycling',
    'swimming',
    'gym',
    'yoga',
    'team_sport',
    'other_exercise',
  ])('keeps manual intensity estimates ordered for %s', (exerciseId) => {
    const estimates = (['light', 'moderate', 'vigorous', 'very_vigorous'] as const)
      .map((manualIntensity) => calculateExerciseHydration({
        ...baseInput,
        exerciseId,
        distance: null,
        manualIntensity,
      }).waterCompensationMl);

    expect(estimates[1]).toBeGreaterThanOrEqual(estimates[0]);
    expect(estimates[2]).toBeGreaterThan(estimates[1]);
    expect(estimates[3]).toBeGreaterThan(estimates[2]);
  });

  it('does not allow an invalid distance to create NaN', () => {
    const result = calculateExerciseHydration({ ...baseInput, distance: Number.NaN });

    expect(Number.isFinite(result.waterCompensationMl)).toBe(true);
    expect(result.isDistanceBased).toBe(false);
    expect(getExerciseDistanceError({ ...baseInput, distance: Number.NaN })).not.toBeNull();
  });

  it('converts swimming meters and calculates the 100 m pace', () => {
    const result = calculateExerciseHydration({
      ...baseInput,
      exerciseId: 'swimming',
      distance: 1000,
      distanceUnit: 'm',
    });

    expect(result.distanceKm).toBe(1);
    expect(result.averageSpeedKmh).toBe(2);
    expect(result.paceSecondsPer100m).toBe(180);
  });

  it('caps extreme estimates at 800 ml per hour', () => {
    const result = calculateExerciseHydration({
      exerciseId: 'team_sport',
      durationMinutes: 120,
      weightKg: 300,
      heightCm: 120,
      sweatLevel: 'heavy',
      manualIntensity: 'very_vigorous',
    });

    expect(result.isCapped).toBe(true);
    expect(result.waterCompensationMl).toBe(1600);
  });
});
