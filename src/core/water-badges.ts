import { recordedWaterMl, type WaterRecord } from './water-plan';

export const WATER_BADGES = [
  { id: 'first-water', title: 'İlk yudum', description: 'İlk su kaydınızı ekleyin.', days: 0 },
  { id: 'daily-goal', title: 'Günün yıldızı', description: 'Bir gün kişisel su hedefinize ulaşın.', days: 1 },
  { id: 'streak-3', title: '3 günlük seri', description: 'Üst üste 3 gün su hedefinize ulaşın.', days: 3 },
  { id: 'streak-7', title: '7 günlük seri', description: 'Üst üste 7 gün su hedefinize ulaşın.', days: 7 },
  { id: 'streak-14', title: '14 günlük seri', description: 'Üst üste 14 gün su hedefinize ulaşın.', days: 14 },
  { id: 'streak-30', title: '30 günlük seri', description: 'Üst üste 30 gün su hedefinize ulaşın.', days: 30 },
] as const;

export type WaterBadgeId = typeof WATER_BADGES[number]['id'];
type BadgeDay = WaterRecord & { date: string; goal: number };

function calendarDay(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

/** Derived locally from plain-water records. No new database, permissions or rewards for excess intake. */
export function waterBadgeAchievements(input: {
  history: readonly BadgeDay[];
  currentDate: string;
  consumed: number;
  dailyGoal: number;
  currentStreak: number;
  longestStreak: number;
}) {
  const records = new Map<string, BadgeDay>();
  for (const record of input.history) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(record.date) && record.date < input.currentDate) {
      records.set(record.date, record);
    }
  }
  records.set(input.currentDate, {
    date: input.currentDate, consumed: input.consumed, goal: input.dailyGoal, trackingMode: 'water',
  });

  let firstWater = false;
  let run = 0;
  let previousCompletedDay: number | undefined;
  let best = Math.max(0,
    Number.isFinite(input.currentStreak) ? Math.floor(input.currentStreak) : 0,
    Number.isFinite(input.longestStreak) ? Math.floor(input.longestStreak) : 0);

  for (const record of [...records.values()].sort((a, b) => a.date.localeCompare(b.date))) {
    const water = recordedWaterMl(record);
    firstWater ||= water > 0;
    if (!(Number.isFinite(record.goal) && record.goal > 0 && water >= record.goal)) continue;
    const day = calendarDay(record.date);
    run = previousCompletedDay !== undefined && day - previousCompletedDay === 1 ? run + 1 : 1;
    previousCompletedDay = day;
    best = Math.max(best, run);
  }

  // Historic bests survive a broken current streak. Removing/resetting records remains meaningful.
  return WATER_BADGES.map((badge) => ({
    ...badge,
    earned: badge.id === 'first-water' ? firstWater || best > 0 : best >= badge.days,
    bestStreak: best,
  }));
}

export type WaterBadgeAchievement = ReturnType<typeof waterBadgeAchievements>[number];
