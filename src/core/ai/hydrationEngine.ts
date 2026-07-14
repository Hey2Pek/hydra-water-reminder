import type { UserProfile, BeverageLog, ExerciseLog } from '../../store/useAppStore';

// ─── Types ──────────────────────────────────────────────────
interface ContextData {
  temperature: number;
  humidity: number;
  steps: number;
}

interface TimeSlot {
  hour: number;
  label: string;
  amount: number;   // ml recommended for this slot
  reason: string;
}

// ─── HydrationEngine ───────────────────────────────────────
export class HydrationEngine {

  /**
   * Calculates base daily water need from physical profile.
   * Formula: Weight(kg) × 33ml base, adjusted by age, gender, height.
   */
  static calculateBaseGoal(profile: UserProfile): number {
    if (!profile.weight) return 2000;

    // Base: 33ml per kg
    let base = profile.weight * 33;

    // Gender adjustment
    if (profile.gender === 'male') {
      base *= 1.05;
    } else if (profile.gender === 'female') {
      base *= 0.95;
    }

    // Age adjustment
    if (profile.age) {
      if (profile.age > 55) base *= 0.93;
      else if (profile.age > 40) base *= 0.97;
      else if (profile.age < 18) base *= 1.05;
    }

    // Height adjustment (taller people have more surface area → more water loss)
    if (profile.height && profile.height > 180) {
      base += 100;
    } else if (profile.height && profile.height < 160) {
      base -= 50;
    }

    return Math.round(base);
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

    // ── Activity Level ──
    const activityMultipliers = {
      sedentary: 1.0,
      light: 1.08,
      moderate: 1.15,
      active: 1.25,
      very_active: 1.4,
    };
    goal *= activityMultipliers[profile.activityLevel];

    // ── Exercise Duration ──
    // Add ~200ml per 30 minutes of exercise
    if (profile.exerciseDuration > 0) {
      goal += Math.round((profile.exerciseDuration / 30) * 200);
    }

    // ── Sweat Level ──
    const sweatMultipliers = { low: 1.0, moderate: 1.05, heavy: 1.15 };
    goal *= sweatMultipliers[profile.sweatLevel];

    // ── Caffeine (diuretic effect) ──
    // Each cup of coffee → +80ml compensatory hydration
    if (profile.caffeineIntake > 0) {
      goal += profile.caffeineIntake * 80;
    }

    // ── Alcohol (dehydrating) ──
    // Each drink → +150ml compensatory hydration
    if (profile.alcoholIntake > 0) {
      goal += profile.alcoholIntake * 150;
    }

    // ── Fever / Illness ──
    if (profile.hasFever) {
      goal *= 1.2;
    }

    // ── Weather Impact (if context available) ──
    if (context) {
      // Temperature: +50ml for every degree above 28°C
      if (context.temperature > 28) {
        goal += (context.temperature - 28) * 50;
      }

      // Low humidity → more trans-epidermal water loss
      if (context.humidity < 30) {
        goal *= 1.08;
      } else if (context.humidity < 50) {
        goal *= 1.03;
      }

      // Steps: +200ml per 4000 steps
      if (context.steps > 0) {
        goal += Math.floor(context.steps / 4000) * 200;
      }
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
    const wakeHour = parseInt(safeWake.split(':')[0], 10);
    const sleepHour = parseInt(safeSleep.split(':')[0], 10);

    const adjustedSleepHour = sleepHour <= wakeHour ? sleepHour + 24 : sleepHour;
    const wakingHours = adjustedSleepHour - wakeHour;

    if (wakingHours <= 0) return [];

    const totalSlots = Math.min(wakingHours, 16); // max 16 hourly slots
    const currentHour = new Date().getHours();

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

    const baselineSlots: { hour: number; label: string; originalAmount: number; reason: string; i: number }[] = [];
    let allocatedSum = 0;
    for (let i = 0; i < totalSlots; i++) {
      const hour = (wakeHour + i) % 24;
      const { weight, reason } = getWeight(i);
      let amount = 0;
      if (i === totalSlots - 1) {
        amount = dailyGoal - allocatedSum;
      } else {
        amount = Math.round((weight / totalWeight) * dailyGoal);
        allocatedSum += amount;
      }
      const label = `${hour.toString().padStart(2, '0')}:00`;
      baselineSlots.push({ hour, label, originalAmount: amount, reason, i });
    }

    // A slot is "past" if it has already occurred today (handling the waking schedule wrapping past midnight)
    const isSlotPast = (slotHour: number): boolean => {
      const currentHourAdjusted = currentHour < wakeHour && sleepHour <= wakeHour ? currentHour + 24 : currentHour;
      const slotHourAdjusted = slotHour < wakeHour && sleepHour <= wakeHour ? slotHour + 24 : slotHour;
      return slotHourAdjusted < currentHourAdjusted;
    };

    // Recalculate future slots based on remaining goal
    const futureSlots = baselineSlots.filter(s => !isSlotPast(s.hour));
    const futureWeightSum = futureSlots.reduce((acc, s) => acc + getWeight(s.i).weight, 0);
    const remainingGoal = Math.max(dailyGoal - consumed, 0);

    let futureAllocatedSum = 0;
    const slots: TimeSlot[] = baselineSlots.map((s) => {
      const isPast = isSlotPast(s.hour);
      let finalAmount = s.originalAmount;

      if (!isPast) {
        if (remainingGoal <= 0) {
          finalAmount = 0;
        } else {
          const { weight } = getWeight(s.i);
          const isLastFuture = futureSlots.length > 0 && s.hour === futureSlots[futureSlots.length - 1].hour;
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

    const nextTime = new Date(lastDrink.getTime() + intervalMinutes * 60000);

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
      if (context.temperature > 28) {
        goal += (context.temperature - 28) * 50;
      }
      if (context.humidity < 30) {
        goal *= 1.08;
      } else if (context.humidity < 50) {
        goal *= 1.03;
      }
      if (context.steps > 0) {
        goal += Math.floor(context.steps / 4000) * 200;
      }
    }

    return Math.round(goal);
  }

  /**
   * Calculates the "Consistent Hydration Score" (0-100).
   * Not a gamified streak — a health-focused consistency metric.
   */
  static calculateConsistencyScore(
    history: Array<{ consumed: number; goal: number }>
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
