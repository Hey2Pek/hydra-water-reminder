import { canEstimateExerciseWater, estimateExerciseGoalAddition, exerciseGoalAddition } from '../src/core/exercise-water-plan';

const profile = { age: 24, wakeUpTime: '07:00', bedTime: '23:00', hasFever: false };
const input = { durationMinutes: 30, metValue: 8.5, profile, baseGoalMl: 2700 };

it('offers a coarse optional increment, not the entire exercise drinking allocation', () => {
  expect(estimateExerciseGoalAddition(input)).toBe(150);
  expect(estimateExerciseGoalAddition({ ...input, metValue: 3.3 })).toBe(50);
  expect(estimateExerciseGoalAddition({ ...input, metValue: 5.5 })).toBe(100);
  expect(estimateExerciseGoalAddition({ ...input, metValue: 10.5 })).toBe(200);
});
it('is monotonic in pace/intensity and duration within its supported scope', () => {
  expect(estimateExerciseGoalAddition({ ...input, metValue: 10.5 })).toBeGreaterThan(estimateExerciseGoalAddition({ ...input, metValue: 5.5 }));
  expect(estimateExerciseGoalAddition({ ...input, durationMinutes: 60 })).toBeGreaterThan(estimateExerciseGoalAddition(input));
});
test.each([0, 15, 19, 121, NaN, Infinity, -30])('uses advice only for unsupported duration %s', durationMinutes => {
  expect(estimateExerciseGoalAddition({ ...input, durationMinutes })).toBe(0);
});
test.each([0, 2.8, NaN, Infinity, 26])('does not estimate for light/invalid MET %s', metValue => {
  expect(estimateExerciseGoalAddition({ ...input, metValue })).toBe(0);
});
test.each([null, 12, 17, 121, NaN])('does not apply an adult estimate to age %s', age => {
  expect(canEstimateExerciseWater({ ...profile, age })).toBe(false);
  expect(estimateExerciseGoalAddition({ ...input, profile: { ...profile, age } })).toBe(0);
});
test.each(['pregnant', 'breastfeeding'] as const)('keeps %s advice non-numeric', lifeStage => {
  expect(estimateExerciseGoalAddition({ ...input, profile: { ...profile, lifeStage } })).toBe(0);
});
it('uses advice for target-free tracking or reported fever', () => {
  expect(estimateExerciseGoalAddition({ ...input, baseGoalMl: 0 })).toBe(0);
  expect(estimateExerciseGoalAddition({ ...input, profile: { ...profile, hasFever: true } })).toBe(0);
});
it('caps optional product additions without calling the cap a safe drinking limit', () => {
  expect(estimateExerciseGoalAddition({ ...input, durationMinutes: 120, metValue: 20 })).toBe(500);
  expect(estimateExerciseGoalAddition({ ...input, existingAdditionMl: 950 })).toBe(50);
  expect(estimateExerciseGoalAddition({ ...input, existingAdditionMl: 1000 })).toBe(0);
});
it('ignores legacy, malformed and unversioned additions', () => {
  expect(exerciseGoalAddition([{ waterGoalAdditionMl: 500 }, { waterGoalAdditionVersion: 1, waterGoalAdditionMl: NaN },
    { waterGoalAdditionVersion: 1, waterGoalAdditionMl: -100 }, { waterGoalAdditionVersion: 1, waterGoalAdditionMl: 501 }])).toBe(0);
  expect(exerciseGoalAddition(Array.from({ length: 4 }, () => ({ waterGoalAdditionVersion: 1, waterGoalAdditionMl: 500 })))).toBe(1000);
});
it('handles overnight, short and malformed sleep schedules without inflating the estimate', () => {
  expect(estimateExerciseGoalAddition({ ...input, profile: { ...profile, wakeUpTime: '15:00', bedTime: '07:00' } })).toBe(150);
  expect(estimateExerciseGoalAddition({ ...input, profile: { ...profile, wakeUpTime: '08:00', bedTime: '12:00' } })).toBe(150);
  expect(estimateExerciseGoalAddition({ ...input, profile: { ...profile, wakeUpTime: 'bad' } })).toBe(150);
});
