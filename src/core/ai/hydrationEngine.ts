import type { UserProfile, BeverageLog, ExerciseLog } from '../../store/useAppStore';
import { estimateWaterBaseline, activityWaterAllowance } from '../personal-water-goal';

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

  /** Changeable adult starting estimate, not an exact medical requirement. */
  static calculateBaseGoal(profile: UserProfile): number {
    return estimateWaterBaseline(profile);
  }

  /** Activity/weather metadata cannot establish a personal fluid-loss amount. */
  static calculateDynamicGoal(baseGoal: number, profile: UserProfile, _context?: ContextData): number {
    const baseline = Number.isFinite(baseGoal) && baseGoal >= 0 ? baseGoal : estimateWaterBaseline(profile);
    return baseline > 0 ? baseline + activityWaterAllowance(profile) : 0;
  }

  /**
   * Distributes the daily goal across the user's waking hours.
   * Rules:
   * - More water in the morning (rehydration after sleep)
   * - Peak during midday
   * - Reduce before bedtime (avoid nocturia)
   * - Missed portions are never carried forward as a drinking debt
   */
  static generateTimeSlots(
    dailyGoal: number,
    wakeUpTime: string,
    bedTime: string,
    consumed: number = 0,
    now: Date = new Date()
  ): TimeSlot[] {
    if (!Number.isFinite(dailyGoal) || dailyGoal <= 0 || !Number.isFinite(now.getTime())) return [];
    dailyGoal = Math.round(dailyGoal);
    if (dailyGoal <= 0) return [];
    consumed = Number.isFinite(consumed) ? Math.max(0, consumed) : 0;
    const safeWake = wakeUpTime || '07:00';
    const safeSleep = bedTime || '23:00';
    const [wakeHour, wakeMinute = 0] = safeWake.split(':').map(Number);
    const [sleepHour, sleepMinute = 0] = safeSleep.split(':').map(Number);
    const wakeTotalMinutes = wakeHour * 60 + wakeMinute;
    let sleepTotalMinutes = sleepHour * 60 + sleepMinute;
    if (sleepTotalMinutes <= wakeTotalMinutes) sleepTotalMinutes += 24 * 60;

    const wakingMinutes = sleepTotalMinutes - wakeTotalMinutes;
    if (wakingMinutes <= 0) return [];

    const totalSlots = Math.min(Math.ceil(wakingMinutes / 60), 24);
    let currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
    if (sleepTotalMinutes > 24 * 60 && currentTotalMinutes < sleepTotalMinutes - 24 * 60) {
      currentTotalMinutes += 24 * 60;
    }

    // Weight distribution helper
    const getWeight = (hourIndex: number, slotCount = totalSlots): { weight: number; reason: string } => {
      const ratio = hourIndex / slotCount;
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
    // A short waking window is not a reason to compress a full daily target.
    // Keep at least the normal 16-slot planning denominator. This is a UI
    // allocation policy, not a validated medical drinking-rate limit.
    let referenceWeight = 0;
    for (let i = 0; i < 16; i++) referenceWeight += getWeight(i, 16).weight;
    totalWeight = Math.max(totalWeight, referenceWeight);

    const baselineSlots: { hour: number; minute: number; absoluteMinutes: number; label: string; originalAmount: number; reason: string; i: number }[] = [];
    let allocatedSum = 0;
    let cumulativeWeight = 0;
    for (let i = 0; i < totalSlots; i++) {
      const absoluteMinutes = wakeTotalMinutes + i * 60;
      const hour = Math.floor(absoluteMinutes / 60) % 24;
      const minute = absoluteMinutes % 60;
      const { weight, reason } = getWeight(i);
      cumulativeWeight += weight;
      const cumulativeAmount = Math.round((cumulativeWeight / totalWeight) * dailyGoal);
      const amount = Math.max(0, cumulativeAmount - allocatedSum);
      allocatedSum = cumulativeAmount;
      const label = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      baselineSlots.push({ hour, minute, absoluteMinutes, label, originalAmount: amount, reason, i });
    }

    // A slot is "past" if it has already occurred today (handling the waking schedule wrapping past midnight)
    const isSlotPast = (absoluteMinutes: number): boolean => absoluteMinutes < currentTotalMinutes;

    // Recalculate future slots based on remaining goal
    const futureSlots = baselineSlots.filter(s => !isSlotPast(s.absoluteMinutes));
    const remainingGoal = Math.max(dailyGoal - consumed, 0);
    const futureBaselineTotal = futureSlots.reduce((sum, slot) => sum + slot.originalAmount, 0);
    // Missing logs are not measured dehydration. Never move missed portions
    // into later slots to "catch up", especially immediately before bedtime.
    // Earlier intake may reduce future portions, but missing intake cannot
    // increase a slot above its original suggested portion.
    const futureScale = futureBaselineTotal > 0
      ? Math.min(1, remainingGoal / futureBaselineTotal)
      : 0;
    const slots: TimeSlot[] = baselineSlots.map((s) => {
      const isPast = isSlotPast(s.absoluteMinutes);
      let finalAmount = s.originalAmount;

      if (!isPast) {
        // Round down rather than accumulating rounding remainders in the last slot.
        finalAmount = Math.max(0, Math.floor(s.originalAmount * futureScale));
      }

      return {
        hour: s.hour,
        minute: s.minute,
        label: s.label,
        amount: finalAmount,
        reason: remainingGoal <= 0 && !isPast ? 'Kayıtlı sıvı planı tamamlandı' : s.reason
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
      'Bir sonraki içeceğinizde suyu tercih edebilirsiniz.',
    ];
    const msg = messages[Math.floor(Math.random() * messages.length)];

    return { time: nextTime, message: msg };
  }

  /**
   * Legacy compatibility API. Drinks do not create an automatic water debt.
   */
  static calculateBeverageCompensation(_logs: BeverageLog[]): number {
    // Compatibility API: beverages no longer create an automatic water debt.
    return 0;
  }

  /**
   * Calculates total water compensation needed for today's exercise logs.
   */
  static calculateExerciseCompensation(_logs: ExerciseLog[]): number {
    // Legacy estimates stay in logs/history but never become new fluid debts.
    return 0;
  }

  /**
   * Calculates full dynamic goal from base + exercise and weather allowances.
   */
  static calculateFullDynamicGoal(
    baseGoal: number,
    _beverageLogs: BeverageLog[],
    _exerciseLogs: ExerciseLog[],
    _context?: { temperature: number; humidity: number; steps: number }
  ): number {
    return Number.isFinite(baseGoal) && baseGoal >= 0 ? Math.round(baseGoal) : 0;
  }

  /**
   * Calculates the "Consistent Hydration Score" (0-100).
   * Not a gamified streak — a health-focused consistency metric.
   */
  static calculateConsistencyScore(
    history: { consumed: number; goal: number }[]
  ): number {
    if (history.length === 0) return 0;

    const recentDays = history.filter(day => day.goal > 0).slice(-7);
    if (recentDays.length === 0) return 0;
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
