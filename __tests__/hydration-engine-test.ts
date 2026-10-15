import { HydrationEngine } from '../src/core/ai/hydrationEngine';
import {
  calculateHourlyWeatherAdjustment,
  createDailyExposurePlan,
  distanceBetweenKm,
  reviseExposurePlanForLocation,
} from '../src/core/ai/weatherExposureEngine';
import type { UserProfile } from '../src/store/useAppStore';

const profile: UserProfile = {
  age: 30,
  gender: 'other',
  weight: 70,
  height: 175,
  activityLevel: 'sedentary',
  exerciseDuration: 0,
  sweatLevel: 'low',
  caffeineIntake: 0,
  alcoholIntake: 0,
  wakeUpTime: '07:30',
  bedTime: '23:00',
  city: 'İstanbul',
  hasFever: false,
};

describe('HydrationEngine', () => {
  it('uses the explicit general reference instead of multiplying body weight', () => {
    expect(HydrationEngine.calculateBaseGoal(profile)).toBe(1800);
  });

  it('keeps the adult demographic floor for a low body weight', () => {
    expect(HydrationEngine.calculateBaseGoal({
      ...profile,
      gender: 'male',
      weight: 50,
    })).toBe(2000);
  });

  it('does not infer a numeric personal loss from current weather', () => {
    const goal = HydrationEngine.calculateDynamicGoal(2000, profile, {
      temperature: 32,
      humidity: 25,
      steps: 0,
    });

    expect(goal).toBe(2000);
  });

  it('keeps wake-up minutes in generated time slots', () => {
    const slots = HydrationEngine.generateTimeSlots(2000, '07:30', '23:00');

    expect(slots[0].label).toBe('07:30');
    expect(slots.every((slot) => slot.minute === 30)).toBe(true);
  });

  it('does not reward overhydration above 120 percent as perfect consistency', () => {
    const score = HydrationEngine.calculateConsistencyScore([
      { consumed: 1000, goal: 1000 },
      { consumed: 1400, goal: 1000 },
    ]);

    expect(score).toBe(80);
  });
});

describe('WeatherExposureEngine', () => {
  const date = '2026-07-17';
  const at = (hour: number) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).getTime();

  it('keeps completed hours and replaces only the remaining day after travel', () => {
    const bursaForecast = Array.from({ length: 16 }, (_, index) => ({
      timestamp: at(7 + index),
      temperature: 24,
      humidity: 45,
      apparentTemperature: 24,
    }));
    const istanbulForecast = Array.from({ length: 16 }, (_, index) => ({
      timestamp: at(7 + index),
      temperature: 38,
      humidity: 55,
      apparentTemperature: 40,
    }));
    const original = createDailyExposurePlan({
      date,
      wakeUpTime: '07:00',
      bedTime: '23:00',
      hourly: bursaForecast,
      locationName: 'Bursa',
      now: at(8),
    });

    const revised = reviseExposurePlanForLocation({
      existing: original,
      hourly: istanbulForecast,
      locationName: 'İstanbul',
      changedAt: at(20),
      wakeUpTime: '07:00',
      bedTime: '23:00',
    });

    expect(revised.slots.filter((slot) => slot.endAt <= at(20)))
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ locationName: 'Bursa', status: 'locked' }),
      ]));
    expect(revised.slots.filter((slot) => slot.startAt >= at(20)))
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ locationName: 'İstanbul', status: 'forecast' }),
      ]));
    expect(revised.revisionDeltaMl).toBe(
      3 * calculateHourlyWeatherAdjustment(40, 55)
    );
  });

  it('does not prescribe extra fluid from extreme weather alone', () => {
    const extremeForecast = Array.from({ length: 24 }, (_, hour) => ({
      timestamp: at(hour),
      temperature: 50,
      humidity: 10,
      apparentTemperature: 55,
    }));
    const plan = createDailyExposurePlan({
      date,
      wakeUpTime: '00:00',
      bedTime: '23:59',
      hourly: extremeForecast,
      locationName: 'Test',
      now: at(0),
    });

    expect(plan.adjustmentMl).toBe(0);
  });

  it('detects Bursa and Istanbul as a meaningful location change', () => {
    expect(distanceBetweenKm(
      { latitude: 40.195, longitude: 29.06 },
      { latitude: 41.0082, longitude: 28.9784 }
    )).toBeGreaterThan(15);
  });
});
