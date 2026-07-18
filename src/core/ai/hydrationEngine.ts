import type { UserProfile, BeverageLog, ExerciseLog } from '../../store/useAppStore';
import { calculateHourlyWeatherAdjustment } from './weatherExposureEngine';

// ─── Types ──────────────────────────────────────────────────
interface ContextData {
  temperature: number;
  humidity: number;
  steps: number;
}

interface TimeSlot {
  hour: number;
  minute: number;
  label: string;
  amount: number;   // ml recommended for this slot
  reason: string;
}

// ─── HydrationEngine ───────────────────────────────────────
export class HydrationEngine {

  /**
   * Estimates an adult drinking-water baseline.
   * There is no universal clinical ml/kg formula, so 30 ml/kg is used as a
   * transparent consumer heuristic with conservative safety bounds.
   */
  static calculateBaseGoal(profile: UserProfile): number {
    const demographicFloor = profile.gender === 'female'
      ? 1700
      : profile.gender === 'male'
        ? 2000
        : 1500;

    if (!profile.weight || !Number.isFinite(profile.weight)) {
      if (profile.gender === 'female') return 1700;
      if (profile.gender === 'male') return 2000;
      return 1850;
    }

    const estimate = profile.weight * 30;
    return Math.round(Math.min(3500, Math.max(demographicFloor, estimate)) / 50) * 50;
  }

  /**
   * Adjusts goal using lifestyle factors and real-time context.
   */
  static calculateDynamicGoal(
    baseGoal: number,
    profile: UserProfile,
    context?: ContextData
  ): number {
    let goal = baseGoal;

    // Habitual non-exercise activity is counted once. Logged workouts are
    // added separately, so exercise duration and sweat profile are not
    // multiplied into this baseline.
    const activityAllowances = {
      sedentary: 0,
      light: 100,
      moderate: 200,
      active: 300,
      very_active: 450,
    };
    goal += activityAllowances[profile.activityLevel];

    // Compatibility path: a context represents one current hour only.
    // Daily weather is handled by the time-based exposure ledger.
    if (context) {
      goal += calculateHourlyWeatherAdjustment(
        context.temperature,
        context.humidity,
        1
      );
    }

    return Math.round(goal);
  }

  /**
   * Distributes the daily goal across the user's waking hours.
   * Rules:
   * - More water in the morning (rehydration after sleep)
   * - Peak during midday
   * - Reduce before bedtime (avoid nocturia)
   * - Post-exercise boost windows
   */
  static generateTimeSlots(
    dailyGoal: number,
    wakeUpTime: string,
    bedTime: string,
    consumed: number = 0
  ): TimeSlot[] {
    const safeWake = wakeUpTime || '07:00';
    const safeSleep = bedTime || '23:00';
    const [wakeHour, wakeMinute = 0] = safeWake.split(':').map(Number);
    const [sleepHour, sleepMinute = 0] = safeSleep.split(':').map(Number);
    const wakeTotalMinutes = wakeHour * 60 + wakeMinute;
    let sleepTotalMinutes = sleepHour * 60 + sleepMinute;
    if (sleepTotalMinutes <= wakeTotalMinutes) sleepTotalMinutes += 24 * 60;

    const wakingMinutes = sleepTotalMinutes - wakeTotalMinutes;
    if (wakingMinutes <= 0) return [];

    const totalSlots = Math.min(Math.ceil(wakingMinutes / 60), 16);
    const now = new Date();
    let currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
    if (sleepTotalMinutes > 24 * 60 && currentTotalMinutes < wakeTotalMinutes) {
      currentTotalMinutes += 24 * 60;
    }

    // Weight distribution helper
    const getWeight = (hourIndex: number): { weight: number; reason: string } => {
      const ratio = hourIndex / totalSlots;
      if (ratio < 0.06) return { weight: 1.8, reason: 'Uykudan sonra hidrasyon' };
      if (ratio < 0.25) return { weight: 1.3, reason: 'Sabah hidrasyonu' };
      if (ratio < 0.5) return { weight: 1.4, reason: 'Zirve aktivite saatleri' };
      if (ratio < 0.7) return { weight: 1.1, reason: 'Öğleden sonra dengesi' };
      if (ratio < 0.85) return { weight: 0.8, reason: 'Günü bitirirken' };
      return { weight: 0.4, reason: 'Uykudan önce minimum' };
    };

    // Calculate baseline slots (original plan)
    let totalWeight = 0;
    for (let i = 0; i < totalSlots; i++) {
      totalWeight += getWeight(i).weight;
    }

    const baselineSlots: { hour: number; minute: number; absoluteMinutes: number; label: string; originalAmount: number; reason: string; i: number }[] = [];
    let allocatedSum = 0;
    for (let i = 0; i < totalSlots; i++) {
      const absoluteMinutes = wakeTotalMinutes + i * 60;
      const hour = Math.floor(absoluteMinutes / 60) % 24;
      const minute = absoluteMinutes % 60;
      const { weight, reason } = getWeight(i);
      let amount = 0;
      if (i === totalSlots - 1) {
        amount = dailyGoal - allocatedSum;
      } else {
        amount = Math.round((weight / totalWeight) * dailyGoal);
        allocatedSum += amount;
      }
      const label = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      baselineSlots.push({ hour, minute, absoluteMinutes, label, originalAmount: amount, reason, i });
    }

    // A slot is "past" if it has already occurred today (handling the waking schedule wrapping past midnight)
    const isSlotPast = (absoluteMinutes: number): boolean => absoluteMinutes < currentTotalMinutes;

    // Recalculate future slots based on remaining goal
    const futureSlots = baselineSlots.filter(s => !isSlotPast(s.absoluteMinutes));
    const futureWeightSum = futureSlots.reduce((acc, s) => acc + getWeight(s.i).weight, 0);
    const remainingGoal = Math.max(dailyGoal - consumed, 0);

    let futureAllocatedSum = 0;
    const slots: TimeSlot[] = baselineSlots.map((s) => {
      const isPast = isSlotPast(s.absoluteMinutes);
      let finalAmount = s.originalAmount;

      if (!isPast) {
        if (remainingGoal <= 0) {
          finalAmount = 0;
        } else {
          const { weight } = getWeight(s.i);
          const isLastFuture = futureSlots.length > 0 && s.i === futureSlots[futureSlots.length - 1].i;
          if (isLastFuture) {
            finalAmount = remainingGoal - futureAllocatedSum;
          } else {
            finalAmount = Math.round((weight / futureWeightSum) * remainingGoal);
            futureAllocatedSum += finalAmount;
          }
        }
      }

      return {
        hour: s.hour,
        minute: s.minute,
        label: s.label,
        amount: finalAmount,
        reason: remainingGoal <= 0 && !isPast ? 'Hedefe ulaşıldı! 🎉' : s.reason
      };
    });

    return slots;
  }


  /**
   * Returns the next optimal drink time based on today's logs and schedule.
   */
  static getNextDrinkTime(
    lastDrinkTimestamp: number | null,
    wakeUpTime: string,
    bedTime: string
  ): { time: Date; message: string } {
    const now = new Date();
    const safeBedTime = bedTime || '23:00';
    const safeWakeTime = wakeUpTime || '07:00';
    const sleepHour = parseInt(safeBedTime.split(':')[0], 10);
    const wakeHour = parseInt(safeWakeTime.split(':')[0], 10);

    // If no drink today, suggest right now
    if (!lastDrinkTimestamp) {
      return {
        time: now,
        message: 'Güne bir bardak su ile başlayın.',
      };
    }

    const lastDrink = new Date(lastDrinkTimestamp);
    const minutesSinceLast = (now.getTime() - lastDrink.getTime()) / 60000;

    // Default interval: 60-90 minutes
    let intervalMinutes = 75;

    // If it's been a while, suggest sooner
    if (minutesSinceLast > 120) {
      return {
        time: now,
        message: 'Son yudumunuzdan bu yana biraz zaman geçti.',
      };
    }

    const nextTime = new Date(Math.max(
      lastDrink.getTime() + intervalMinutes * 60000,
      now.getTime()
    ));

    // Don't suggest close to bedtime — handle overnight schedules properly
    const currentHour = now.getHours();
    // Normalize hours for overnight schedules (e.g., bedTime=01:00)
    const effectiveCurrentHour = (sleepHour <= wakeHour && currentHour < wakeHour)
      ? currentHour + 24
      : currentHour;
    const effectiveSleepHour = (sleepHour <= wakeHour)
      ? sleepHour + 24
      : sleepHour;

    if (effectiveCurrentHour >= effectiveSleepHour - 1) {
      return {
        time: nextTime,
        message: 'Yatma vakti yaklaşıyor. Gerekirse sadece ufak bir yudum alın.',
      };
    }

    // Natural, non-cringe messages
    const messages = [
      'Bir sonraki bardağınız için harika bir zaman.',
      'Günün temposunu kaybetmeyin.',
      'Vücudunuz size teşekkür edecek.',
      'Hedefinizde kalın.',
      'Bu saatlik hedefe neredeyse ulaştınız.',
    ];
    const msg = messages[Math.floor(Math.random() * messages.length)];

    return { time: nextTime, message: msg };
  }

  /**
   * Calculates total water compensation needed for today's beverage logs.
   */
  static calculateBeverageCompensation(logs: BeverageLog[]): number {
    return logs.reduce((sum, log) => sum + log.waterCompensation, 0);
  }

  /**
   * Calculates total water compensation needed for today's exercise logs.
   */
  static calculateExerciseCompensation(logs: ExerciseLog[]): number {
    return logs.reduce((sum, log) => sum + log.waterCompensation, 0);
  }

  /**
   * Calculates full dynamic goal from base + beverage + exercise compensations.
   */
  static calculateFullDynamicGoal(
    baseGoal: number,
    beverageLogs: BeverageLog[],
    exerciseLogs: ExerciseLog[],
    context?: { temperature: number; humidity: number; steps: number }
  ): number {
    let goal = baseGoal;
    goal += HydrationEngine.calculateBeverageCompensation(beverageLogs);
    goal += HydrationEngine.calculateExerciseCompensation(exerciseLogs);

    if (context) {
      goal += calculateHourlyWeatherAdjustment(
        context.temperature,
        context.humidity,
        1
      );
    }

    return Math.round(goal);
  }

  /**
   * Calculates the "Consistent Hydration Score" (0-100).
   * Not a gamified streak — a health-focused consistency metric.
   */
  static calculateConsistencyScore(
    history: { consumed: number; goal: number }[]
  ): number {
    if (history.length === 0) return 0;

    const recentDays = history.slice(-7);
    let score = 0;

    for (const day of recentDays) {
      const ratio = day.consumed / day.goal;
      // Perfect is 80-120% of goal (overhydrating isn't ideal either)
      if (ratio >= 0.8 && ratio <= 1.2) {
        score += 100 / recentDays.length;
      } else if (ratio >= 0.6) {
        score += 60 / recentDays.length;
      } else if (ratio >= 0.4) {
        score += 30 / recentDays.length;
      }
    }

    return Math.round(Math.min(score, 100));
  }
}
