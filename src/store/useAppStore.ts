import { create } from 'zustand';
import { defaultUnitPreferences, normalizeUnitPreferences, type UnitPreferences, type RegionalSettings } from '../core/units';
import { readDeviceRegion } from '../core/device-region';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage, storageHealth } from '../db/storage';
import { getLogicalDate } from '../core/logical-date';
import { trackingStartDate } from '../core/water-history';
import { isValidDrinkAmount } from '../core/fluid-intake';
import { DEFAULT_WATER_GOAL_ML, isValidWaterGoal, recordedWaterMl, waterGoalForUpgrade } from '../core/water-plan';
import type { LifeStage } from '../core/fluid-plan';
import { estimatePersonalWaterGoal } from '../core/personal-water-goal';
import { calculateExerciseHydration, getExerciseDistanceError } from '../core/ai/exercise-hydration-engine';
import { canEstimateExerciseWater, estimateExerciseGoalAddition, exerciseGoalAddition, EXERCISE_WATER_PLAN_VERSION } from '../core/exercise-water-plan';
import type { WeatherExposurePlan } from '../core/ai/weatherExposureEngine';
import { isWeatherAttribution, type AppleWeatherAttribution } from '../core/weather/attribution';
import { isValidWeekendSchedule, type WeekendReminderSchedule } from '../core/notifications/reminder-plan';
import { isExternalWaterEntry, newWaterDataEpoch, type ExternalWaterEntry } from '../core/external-water-entry';
import { emptyWaterCollection, normalizeWaterCollection, reconcileWaterCollection, type WaterCollection } from '../core/water-collection';
import { isWaterAppearanceId, waterAppearances, type WaterAppearanceId } from '../design-system/theme/water-appearances';
import type {
  ExerciseCalculationBreakdown,
  ExerciseDistanceUnit,
  ExerciseIntensity,
} from '../core/ai/exercise-hydration-engine';
export { getLogicalDate } from '../core/logical-date';

// ─── Utilities ──────────────────────────────────────────────
const STORE_KEY = 'hydra-app-storage';
const STORE_VERSION = 5;

/** Verilen tarihin bir önceki gününü YYYY-MM-DD olarak döndürür */
const getPreviousDate = (dateStr: string): string => {
  const d = new Date(dateStr + 'T12:00:00'); // UTC sorunlarını önlemek için 12:00
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** İki tarih arasındaki gün farkını hesaplar */
const daysBetween = (dateStr1: string, dateStr2: string): number => {
  const d1 = new Date(dateStr1 + 'T12:00:00');
  const d2 = new Date(dateStr2 + 'T12:00:00');
  return Math.round(Math.abs(d2.getTime() - d1.getTime()) / (24 * 60 * 60 * 1000));
};

// ─── Types ──────────────────────────────────────────────────
export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type SweatLevel = 'low' | 'moderate' | 'heavy';
export type NotificationFrequency = 'low' | 'normal' | 'high' | 'custom';
export type LocationMode = 'automatic' | 'manual' | 'off';

export interface StoredLocation {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  observedAt: number;
}

export interface LocationWeatherUpdate {
  location: StoredLocation;
  city?: string;
  weatherObservedAt?: number;
  temperature: number;
  humidity: number;
  apparentTemperature: number;
  attribution?: AppleWeatherAttribution;
  plan?: WeatherExposurePlan;
}

export interface UserProfile {
  lifeStage?: LifeStage;
  age: number | null;
  gender: Gender | null;
  weight: number | null;        // kg
  height: number | null;        // cm
  activityLevel: ActivityLevel;
  exerciseDuration: number;     // minutes per day (onboarding default)
  sweatLevel: SweatLevel;
  caffeineIntake: number;       // cups per day (onboarding default)
  alcoholIntake: number;        // drinks per day (onboarding default)
  wakeUpTime: string;           // "HH:mm"
  bedTime: string;              // "HH:mm"
  city: string;
  hasFever: boolean;
}

export interface WaterLog {
  source?: 'widget' | 'notification';
  id: string;
  amount: number;               // ml
  timestamp: number;            // Date.now()
}

export interface BeverageLog {
  caffeineMg?: number | null;
  freeSugarG?: number | null;
  nutritionVersion?: 1;
  id: string;
  beverageId: string;           // beverageCatalog'daki id
  beverageName: string;
  emoji: string;
  quantity: number;             // kaç porsiyon
  amountMl?: number;            // absent on legacy entries; never infer a volume
  waterCompensation: number;    // legacy field; new entries always zero
  timestamp: number;
}

export interface ExerciseLog {
  id: string;
  exerciseId: string;           // exercisePreset id
  exerciseName: string;
  emoji: string;
  durationMinutes: number;
  distance?: number;
  distanceUnit?: ExerciseDistanceUnit;
  averageSpeedKmh?: number;
  paceSeconds?: number;
  paceUnit?: 'per_km' | 'per_100m';
  intensity?: ExerciseIntensity;
  metValue?: number;
  calculationVersion?: number;
  calculationBreakdown?: ExerciseCalculationBreakdown;
  waterCompensation: number;    // retired sweat-loss field; always zero on new entries
  waterGoalAdditionMl?: number; // explicit, optional habit-goal increment, not consumed water
  waterGoalAdditionVersion?: number;
  timestamp: number;
}

export interface CustomCup {
  id: string;
  name: string;
  amount: number;               // ml
}

export interface LegacyFluidDay { date: string; consumed: number; goal: number; baseGoal: number }
export interface DailyRecord {
  trackingMode?: 'water';
  legacyFluid?: LegacyFluidDay;
  planVersion?: 2 | 3;
  intakeVersion?: 1;            // absent: historical plain-water-only tracking
  date: string;                 // "YYYY-MM-DD"
  consumed: number;             // ml
  goal: number;                 // ml (the chosen goal for that archived day)
  baseGoal: number;             // ml (legacy alias retained for stored records)
  logs: WaterLog[];
  beverageLogs: BeverageLog[];
  exerciseLogs: ExerciseLog[];
}

// ─── State Interface ────────────────────────────────────────
interface AppState {
  hasHydrated: boolean;
  unitPreferences: UnitPreferences;
  regionalSettings: RegionalSettings;
  setUnitPreferences: (preferences: Partial<UnitPreferences>) => void;
  refreshRegionalSettings: () => void;
  waterSaveFeedback: { amount: number; id: number } | null;
  setWaterSaveFeedback: (amount: number | null) => void;
  waterCollection: WaterCollection;
  reconcileWaterCollection: () => void;
  selectWaterAppearance: (id: WaterAppearanceId) => void;

  // Onboarding
  isOnboarded: boolean;
  onboardingStep: number;

  // User data
  userProfile: UserProfile;

  // Plain-water tracking; legacy drink data is retained but never credited.
  trackingMode: 'water';
  waterGoalMl: number;
  waterGoalMode: 'calculated' | 'manual';
  legacyFluidDay?: LegacyFluidDay;
  legacyFluidStats?: { currentStreak: number; longestStreak: number; lastGoalMetDate: string | null };
  intakeVersion?: 1;
  planVersion?: 2 | 3;
  manualFluidGoalMl: number | null;
  previousPlanBaseGoalMl?: number;
  waterHabitGoalMl: number | null;
  baseGoal: number;             // Legacy alias of waterGoalMl
  dailyGoal: number;            // Base habit goal plus explicitly accepted exercise additions
  consumed: number;
  todayLogs: WaterLog[];
  todayBeverageLogs: BeverageLog[];
  todayExerciseLogs: ExerciseLog[];
  history: DailyRecord[];
  trackingStartedDate: string | null;
  waterDataEpoch: string;
  externalWaterReceipts: string[];
  notificationActionReceipts: string[];
  lastResetDate: string;        // "YYYY-MM-DD" — tracks when data was last reset

  // Streak tracking
  currentStreak: number;        // Mevcut seri sayısı
  longestStreak: number;        // En uzun seri
  longestStreakBeforeToday?: number;
  lastGoalMetDate: string | null; // Hedefe en son ulaşılan tarih (YYYY-MM-DD)
  todayGoalMet: boolean;        // Bugün hedefe ulaşıldı mı?

  // Quick-add modal (shared for tab bar + button)
  showQuickAddModal: boolean;

  // Custom cups
  customCups: CustomCup[];

  // Weather context
  weatherProvider: 'apple-weather' | null;
  weatherAttribution: AppleWeatherAttribution | null;
  weatherTemp: number | null;
  weatherHumidity: number | null;
  weatherApparentTemp: number | null;
  weatherUpdatedAt: number | null;
  weatherExposurePlan: WeatherExposurePlan | null;
  weatherAdjustmentMl: number;
  lastWeatherGoalChangeMl: number;
  lastWeatherGoalChangeReason: 'daily-plan' | 'location-change' | null;

  // Location preferences (coordinates are rounded before persistence)
  locationMode: LocationMode;
  locationRevision: number;
  lastLocation: StoredLocation | null;
  backgroundLocationEnabled: boolean;

  // Preferences
  notificationsEnabled: boolean;
  notificationFrequency: NotificationFrequency;
  customNotificationInterval: number; // in hours
  weekendReminderSchedule: WeekendReminderSchedule | null;
  reminderSnoozedUntil: number | null;
  focusModeEnabled: boolean;

  // ─── Actions ──────────────────────────────────────
  setOnboarded: (status: boolean) => void;
  setOnboardingStep: (step: number) => void;
  updateProfile: (profile: Partial<UserProfile>) => void;
  useCalculatedWaterGoal: () => void;

  addWater: (amount: number) => void;
  importExternalWater: (entry: ExternalWaterEntry) => boolean;
  removeWater: (id: string) => void;
  setWaterGoal: (goal: number) => void;
  resetDaily: () => void;
  checkAndResetDay: () => void;
  setWaterHabitGoal: (goal: number | null) => void;
  setManualFluidGoal: (goal: number | null) => void;
  setDailyGoal: (goal: number) => void;
  setBaseGoal: (goal: number) => void;

  // Beverage & Exercise actions
  addBeverage: (log: Omit<BeverageLog, 'id' | 'timestamp'>) => void;
  removeBeverage: (id: string) => void;
  addExercise: (log: Omit<ExerciseLog, 'id' | 'timestamp'>) => void;
  removeExercise: (id: string) => void;
  recalculateDailyGoal: () => void;

  addCustomCup: (cup: CustomCup) => void;
  removeCustomCup: (id: string) => void;

  setWeather: (temp: number, humidity: number, apparentTemp?: number) => void;
  applyLocationWeather: (update: LocationWeatherUpdate) => void;
  setLocationMode: (mode: LocationMode) => void;
  setBackgroundLocationEnabled: (enabled: boolean) => void;
  disableLocationAdaptation: () => void;
  toggleFocusMode: () => void;
  toggleNotifications: () => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setNotificationFrequency: (freq: NotificationFrequency, customInterval?: number) => void;
  setWeekendReminderSchedule: (schedule: WeekendReminderSchedule | null) => void;
  setReminderSnoozedUntil: (timestamp: number | null) => void;
  rememberNotificationAction: (id: string) => void;
  setShowQuickAddModal: (show: boolean) => void;
  resetAll: () => void;
  resetWaterData: () => void;
}

// ─── Default Values ─────────────────────────────────────────
const defaultProfile: UserProfile = {
  age: null,
  gender: null,
  weight: null,
  height: null,
  activityLevel: 'moderate',
  exerciseDuration: 30,
  sweatLevel: 'moderate',
  caffeineIntake: 1,
  alcoholIntake: 0,
  wakeUpTime: '07:00',
  bedTime: '23:00',
  city: '',
  hasFever: false,
};

const defaultCups: CustomCup[] = [
  { id: 'small', name: 'Small Glass', amount: 100 },
  { id: 'medium', name: 'Glass', amount: 250 },
  { id: 'large', name: 'Bottle', amount: 500 },
];

// Old compensation fields never count; only explicit new-version consent does.
function calculateDailyGoalFromState(baseGoal: number, _beverages: BeverageLog[],
  exercises: ExerciseLog[], _weather: number): number {
  return Number.isFinite(baseGoal) && baseGoal > 0 ? Math.round(baseGoal) + exerciseGoalAddition(exercises) : 0;
}

function upsertHistoryRecord(history: DailyRecord[], record: DailyRecord): DailyRecord[] {
  const withoutSameDate = history.filter((item) => item.date !== record.date);
  // Keep the full on-device archive until the user explicitly resets it.
  return [...withoutSameDate, record].sort((a, b) => a.date.localeCompare(b.date));
}

/** History'den geriye doğru tarayarak doğru streak'i hesaplar */
function recalculateStreakFromHistory(
  history: DailyRecord[],
  todayGoalMet: boolean,
  todayDate: string
): number {
  let streak = 0;

  // Bugün hedef karşılandıysa bugünü say
  if (todayGoalMet) {
    streak = 1;
  }

  // Dünden geriye doğru history'de ardışık başarılı günleri say
  let checkDate = todayGoalMet ? getPreviousDate(todayDate) : getPreviousDate(todayDate);

  // Eğer bugün henüz hedef karşılanmadıysa, dün karşılanmışsa oradan başla
  if (!todayGoalMet) {
    const yesterdayRecord = history.find(h => h.date === checkDate);
    if (yesterdayRecord && yesterdayRecord.goal > 0 && recordedWaterMl(yesterdayRecord) >= yesterdayRecord.goal) {
      streak = 1;
      checkDate = getPreviousDate(checkDate);
    } else {
      return 0;
    }
  }

  // Geriye doğru ardışık günleri say
  while (true) {
    const record = history.find(h => h.date === checkDate);
    if (record && record.goal > 0 && recordedWaterMl(record) >= record.goal) {
      streak++;
      checkDate = getPreviousDate(checkDate);
    } else {
      break;
    }
  }

  return streak;
}

function findLatestGoalMetDate(history: DailyRecord[]): string | null {
  const latest = [...history]
    .filter((record) => record.goal > 0 && recordedWaterMl(record) >= record.goal)
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  return latest?.date ?? null;
}

function calculateGoalStatusUpdate(
  state: Pick<
    AppState,
    'todayGoalMet' | 'lastGoalMetDate' | 'currentStreak' | 'longestStreak' | 'longestStreakBeforeToday' | 'history'
  >,
  consumed: number,
  goal: number
): Partial<Pick<AppState, 'todayGoalMet' | 'lastGoalMetDate' | 'currentStreak' | 'longestStreak' | 'longestStreakBeforeToday'>> {
  const isGoalMet = goal > 0 && consumed >= goal;
  if (isGoalMet === state.todayGoalMet) return {};

  const today = getLogicalDate();

  if (isGoalMet) {
    const yesterday = getPreviousDate(today);
    const newStreak = state.lastGoalMetDate === yesterday
      ? state.currentStreak + 1
      : 1;

    return {
      todayGoalMet: true,
      lastGoalMetDate: today,
      currentStreak: newStreak,
      longestStreakBeforeToday: state.longestStreak,
      longestStreak: Math.max(state.longestStreak, newStreak),
    };
  }

  return {
    todayGoalMet: false,
    longestStreak: state.longestStreakBeforeToday ?? state.longestStreak,
    lastGoalMetDate: state.todayGoalMet && state.lastGoalMetDate === today && state.currentStreak > 1
      ? getPreviousDate(today) : findLatestGoalMetDate(state.history),
    currentStreak: Math.max(recalculateStreakFromHistory(state.history, false, today),
      state.todayGoalMet && state.lastGoalMetDate === today ? Math.max(0, state.currentStreak - 1) : 0),
  };
}

// ─── Store ──────────────────────────────────────────────────
export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      unitPreferences: { ...defaultUnitPreferences },
      regionalSettings: readDeviceRegion(),
      setUnitPreferences: preferences => set(state => ({ unitPreferences: normalizeUnitPreferences({ ...state.unitPreferences, ...preferences }) })),
      refreshRegionalSettings: () => {
        // Never persist initial defaults over records still being read at launch.
        if (get().hasHydrated) set({ regionalSettings: readDeviceRegion() });
      },
      waterSaveFeedback: null,
      setWaterSaveFeedback: amount => set(state => ({ waterSaveFeedback: amount == null ? null : { amount, id: (state.waterSaveFeedback?.id ?? 0) + 1 } })),
      waterCollection: emptyWaterCollection(),
      isOnboarded: false,
      onboardingStep: 0,

      userProfile: defaultProfile,

      trackingMode: 'water',
      intakeVersion: undefined,
      planVersion: 3,
      waterGoalMl: DEFAULT_WATER_GOAL_ML,
      waterGoalMode: 'calculated',
      manualFluidGoalMl: null,
      waterHabitGoalMl: null,
      baseGoal: 2000,
      dailyGoal: 2000,
      consumed: 0,
      todayLogs: [],
      todayBeverageLogs: [],
      todayExerciseLogs: [],
      history: [],
      trackingStartedDate: null,
      waterDataEpoch: newWaterDataEpoch(),
      externalWaterReceipts: [],
      notificationActionReceipts: [],
      lastResetDate: getLogicalDate(),

      // Streak defaults
      currentStreak: 0,
      longestStreak: 0,
      longestStreakBeforeToday: 0,
      lastGoalMetDate: null,
      todayGoalMet: false,

      // Quick-add modal
      showQuickAddModal: false,

      customCups: defaultCups,

      weatherProvider: null,
      weatherAttribution: null,
      weatherTemp: null,
      weatherHumidity: null,
      weatherApparentTemp: null,
      weatherUpdatedAt: null,
      weatherExposurePlan: null,
      weatherAdjustmentMl: 0,
      lastWeatherGoalChangeMl: 0,
      lastWeatherGoalChangeReason: null,

      locationMode: 'off',
      locationRevision: 0,
      lastLocation: null,
      backgroundLocationEnabled: false,

      notificationsEnabled: true,
      notificationFrequency: 'normal',
      customNotificationInterval: 1.5,
      weekendReminderSchedule: null,
      reminderSnoozedUntil: null,
      focusModeEnabled: false,

      // ─── Action Implementations ─────────────────────
      reconcileWaterCollection: () => {
        const state = get();
        if (!state.hasHydrated || !state.isOnboarded) return;
        const date = getLogicalDate();
        const collection = reconcileWaterCollection(state.waterCollection, state.history, {
          date, consumed: state.lastResetDate === date ? state.consumed : 0,
          goal: state.dailyGoal, trackingMode: 'water',
        });
        if (JSON.stringify(collection) !== JSON.stringify(state.waterCollection)) set({ waterCollection: collection });
      },
      selectWaterAppearance: (id) => {
        if (!isWaterAppearanceId(id)) return;
        get().reconcileWaterCollection();
        const state = get();
        if (waterAppearances[id].weeks > state.waterCollection.qualifiedWeeks.length) return;
        if (state.waterCollection.selected !== id) set({ waterCollection: { ...state.waterCollection, selected: id } });
      },
      setOnboarded: (status) => set(state => ({ isOnboarded: status,
        trackingStartedDate: status ? state.trackingStartedDate ?? getLogicalDate() : state.trackingStartedDate })),
      setOnboardingStep: (step) => set({ onboardingStep: step }),

      updateProfile: (profile) => {
        get().checkAndResetDay();
        set(state => {
          const userProfile = { ...state.userProfile, ...profile };
          const goal = state.waterGoalMode === 'manual' ? state.waterGoalMl : estimatePersonalWaterGoal(userProfile);
          const todayExerciseLogs = canEstimateExerciseWater(userProfile) && goal > 0 ? state.todayExerciseLogs
            : state.todayExerciseLogs.map(log => ({ ...log, waterGoalAdditionMl: 0 }));
          const dailyGoal = calculateDailyGoalFromState(goal, [], todayExerciseLogs, 0);
          const changedCity = profile.city !== undefined && profile.city !== state.userProfile.city;
          return { userProfile, todayExerciseLogs, waterGoalMl: goal, baseGoal: goal, dailyGoal,
            ...(changedCity ? { lastLocation: null, locationRevision: state.locationRevision + 1,
              weatherProvider: null, weatherAttribution: null, weatherTemp: null,
              weatherHumidity: null, weatherApparentTemp: null, weatherUpdatedAt: null } : {}),
            ...calculateGoalStatusUpdate(state, state.consumed, dailyGoal) };
        });
      },

      useCalculatedWaterGoal: () => {
        get().checkAndResetDay();
        set(state => {
          const goal = estimatePersonalWaterGoal(state.userProfile);
          const todayExerciseLogs = goal > 0 ? state.todayExerciseLogs
            : state.todayExerciseLogs.map(log => ({ ...log, waterGoalAdditionMl: 0 }));
          const dailyGoal = calculateDailyGoalFromState(goal, [], todayExerciseLogs, 0);
          return { waterGoalMode: 'calculated', waterGoalMl: goal, baseGoal: goal, dailyGoal, todayExerciseLogs,
            ...calculateGoalStatusUpdate(state, state.consumed, dailyGoal) };
        });
      },

      setWaterGoal: (goal) => {
        if (!isValidWaterGoal(goal)) return;
        get().checkAndResetDay();
        set(state => {
          const todayExerciseLogs = goal > 0 ? state.todayExerciseLogs
            : state.todayExerciseLogs.map(log => ({ ...log, waterGoalAdditionMl: 0 }));
          const dailyGoal = calculateDailyGoalFromState(goal, [], todayExerciseLogs, 0);
          return { waterGoalMode: 'manual', waterGoalMl: goal, baseGoal: goal, dailyGoal, todayExerciseLogs, planVersion: 3,
            ...calculateGoalStatusUpdate(state, state.consumed, dailyGoal) };
        });
      },

      removeWater: (id) => {
        get().checkAndResetDay();
        set(state => {
          const removed = state.todayLogs.find(log => log.id === id);
          if (!removed) return {};
          const consumed = Math.max(0, state.consumed - removed.amount);
          return { consumed, todayLogs: state.todayLogs.filter(log => log.id !== id),
            ...calculateGoalStatusUpdate(state, consumed, state.dailyGoal) };
        });
      },

      addWater: (amount) => {
        if (!isValidDrinkAmount(amount)) return;
        get().checkAndResetDay();

        const log: WaterLog = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          amount,
          timestamp: Date.now(),
        };
        set((state) => {
          const newConsumed = state.consumed + amount;
          return {
            consumed: newConsumed,
            todayLogs: [...state.todayLogs, log],
            ...calculateGoalStatusUpdate(state, newConsumed, state.dailyGoal),
          };
        });
        // Root layout reconciles reminders when intake, target or day changes.
      },

      importExternalWater: (entry) => {
        if (!isExternalWaterEntry(entry) || entry.epoch !== get().waterDataEpoch || !get().isOnboarded) return false;
        get().checkAndResetDay();
        const date = getLogicalDate(new Date(entry.timestamp));
        const today = getLogicalDate();
        if (date > today) return false;
        let imported = false;
        set(state => {
          if (state.externalWaterReceipts.includes(entry.id) || state.todayLogs.some(log => log.id === entry.id)
            || state.history.some(day => day.logs.some(log => log.id === entry.id))) return {};
          const log: WaterLog = { id: entry.id, amount: entry.amount, timestamp: entry.timestamp, source: entry.source };
          const receipts = [...state.externalWaterReceipts, entry.id].slice(-2048);
          imported = true;
          if (date === today) {
            const consumed = state.consumed + entry.amount;
            return { consumed, todayLogs: [...state.todayLogs, log].sort((a, b) => a.timestamp - b.timestamp),
              externalWaterReceipts: receipts, ...calculateGoalStatusUpdate(state, consumed, state.dailyGoal) };
          }
          // Widget entries can arrive after several days without opening the app.
          // Put them on the actual 04:00-boundary day, never all on today's total.
          const existing = state.history.find(day => day.date === date);
          const updated: DailyRecord = existing
            ? { ...existing, consumed: recordedWaterMl(existing) + entry.amount, intakeVersion: undefined,
              logs: [...existing.logs, log].sort((a, b) => a.timestamp - b.timestamp) }
            : { date, consumed: entry.amount, goal: entry.goal, baseGoal: entry.goal, logs: [log], beverageLogs: [],
              exerciseLogs: [], trackingMode: 'water', planVersion: 3 };
          const history = [...state.history.filter(day => day.date !== date), updated].sort((a, b) => a.date.localeCompare(b.date));
          let best = 0, run = 0, previous = '';
          for (const day of history) {
            if (!(day.goal > 0 && recordedWaterMl(day) >= day.goal)) continue;
            run = previous === getPreviousDate(day.date) ? run + 1 : 1;
            best = Math.max(best, run); previous = day.date;
          }
          const currentStreak = Math.max(state.currentStreak, recalculateStreakFromHistory(history, state.todayGoalMet, today));
          return { history, externalWaterReceipts: receipts, currentStreak,
            longestStreak: Math.max(state.longestStreak, best, currentStreak),
            longestStreakBeforeToday: Math.max(state.longestStreakBeforeToday ?? 0, best),
            lastGoalMetDate: state.todayGoalMet ? today : findLatestGoalMetDate(history),
            trackingStartedDate: !state.trackingStartedDate || date < state.trackingStartedDate ? date : state.trackingStartedDate };
        });
        return imported;
      },

      resetDaily: () => {
        const state = get();
        const today = getLogicalDate();
        const record: DailyRecord = {
          trackingMode: 'water',
          intakeVersion: undefined,
          planVersion: state.planVersion,
          legacyFluid: state.legacyFluidDay?.date === today ? state.legacyFluidDay : undefined,
          date: today,
          consumed: state.consumed,
          goal: state.dailyGoal,
          baseGoal: state.baseGoal,
          logs: state.todayLogs,
          beverageLogs: state.todayBeverageLogs,
          exerciseLogs: state.todayExerciseLogs,
        };
        set((prev) => ({
          trackingMode: 'water',
          intakeVersion: undefined,
          consumed: 0,
          todayLogs: [],
          todayBeverageLogs: [],
          todayExerciseLogs: [],
          lastResetDate: today,
          dailyGoal: calculateDailyGoalFromState(
            prev.baseGoal,
            [],
            [],
            0
          ),
          weatherExposurePlan: null,
          weatherAdjustmentMl: 0,
          weatherUpdatedAt: null,
          lastWeatherGoalChangeMl: 0,
          lastWeatherGoalChangeReason: null,
          history: upsertHistoryRecord(prev.history, record),
          ...calculateGoalStatusUpdate(prev, 0, prev.baseGoal),
        }));
        // Root layout reconciles reminders when intake, target or day changes.
      },

      checkAndResetDay: () => {
        const state = get();
        if (!state.hasHydrated) return;
        const today = getLogicalDate();
        const lastDate = state.lastResetDate;

        // If lastResetDate is missing (first run) just set it
        if (!lastDate) {
          set({ lastResetDate: today });
          return;
        }

        // If the stored date is different from today, archive and reset
        if (lastDate !== today) {
          const nextBase = state.waterGoalMl;
          const gapDays = daysBetween(lastDate, today);
          console.log(`[AppStore] Day changed: ${lastDate} → ${today} (${gapDays} gün fark). Resetting daily data.`);

          // Archive yesterday's data only if there was actual consumption
          if (
            state.consumed > 0
            || state.todayLogs.length > 0
            || state.todayBeverageLogs.length > 0
            || state.todayExerciseLogs.length > 0
          ) {
            const record: DailyRecord = {
              trackingMode: 'water',
              intakeVersion: undefined,
              planVersion: state.planVersion,
              legacyFluid: state.legacyFluidDay?.date === lastDate ? state.legacyFluidDay : undefined,
              date: lastDate,
              consumed: state.consumed,
              goal: state.dailyGoal,
              baseGoal: state.baseGoal,
              logs: state.todayLogs,
              beverageLogs: state.todayBeverageLogs,
              exerciseLogs: state.todayExerciseLogs,
            };
            set((prev) => {
              const newHistory = upsertHistoryRecord(prev.history, record);
              // Streak'i history'den doğrula (güvenlik ağı)
              const verified = recalculateStreakFromHistory(newHistory, false, today);
              // Preserve streak summaries from older, previously truncated archives.
              const verifiedStreak = gapDays === 1 && state.todayGoalMet && state.dailyGoal > 0 && state.consumed >= state.dailyGoal
                ? Math.max(verified, state.currentStreak) : verified;
              return {
                trackingMode: 'water',
                intakeVersion: undefined,
                planVersion: 3,
                baseGoal: nextBase,
                consumed: 0,
                todayLogs: [],
                todayBeverageLogs: [],
                todayExerciseLogs: [],
                lastResetDate: today,
                dailyGoal: calculateDailyGoalFromState(
                  nextBase,
                  [],
                  [],
                  0
                ),
                weatherExposurePlan: null,
                weatherAdjustmentMl: 0,
                weatherUpdatedAt: null,
                lastWeatherGoalChangeMl: 0,
                lastWeatherGoalChangeReason: null,
                history: newHistory,
                todayGoalMet: false,
                longestStreakBeforeToday: state.longestStreak,
                currentStreak: verifiedStreak,
              };
            });
          } else {
            // Hiç veri yoksa da streak'i history'den doğrula
            const verifiedStreak = recalculateStreakFromHistory(state.history, false, today);
            set({
              trackingMode: 'water',
              intakeVersion: undefined,
              planVersion: 3,
              baseGoal: nextBase,
              consumed: 0,
              todayLogs: [],
              todayBeverageLogs: [],
              todayExerciseLogs: [],
              lastResetDate: today,
              dailyGoal: calculateDailyGoalFromState(
                nextBase,
                [],
                [],
                0
              ),
              weatherExposurePlan: null,
              weatherAdjustmentMl: 0,
              weatherUpdatedAt: null,
              lastWeatherGoalChangeMl: 0,
              lastWeatherGoalChangeReason: null,
              todayGoalMet: false,
              longestStreakBeforeToday: state.longestStreak,
              currentStreak: verifiedStreak,
            });
          }
          // Root layout reconciles reminders when intake, target or day changes.
        }
      },

      // Retired fluid-plan aliases are kept for storage/client compatibility only.
      setDailyGoal: (goal) => get().setWaterGoal(goal),
      setBaseGoal: (goal) => get().setWaterGoal(goal),
      setManualFluidGoal: (goal) => get().setWaterGoal(goal ?? DEFAULT_WATER_GOAL_ML),
      setWaterHabitGoal: (goal) => { if (goal !== null) get().setWaterGoal(goal); },

      // Drink entry was removed. Old records remain available in persisted archives.
      addBeverage: (_logData) => {},
      removeBeverage: (id) => set(state => ({ todayBeverageLogs: state.todayBeverageLogs.filter(log => log.id !== id) })),

      // ─── Exercise Actions ─────────────────────────
      addExercise: (logData) => {
        get().checkAndResetDay();
        const state = get();
        const activity = calculateExerciseHydration({ exerciseId: logData.exerciseId,
          durationMinutes: logData.durationMinutes, distance: logData.distance,
          distanceUnit: logData.distanceUnit, manualIntensity: logData.intensity });
        const suggested = getExerciseDistanceError(logData) ? 0 : estimateExerciseGoalAddition({ durationMinutes: logData.durationMinutes,
          metValue: activity.metValue, profile: state.userProfile, baseGoalMl: state.baseGoal,
          existingAdditionMl: exerciseGoalAddition(state.todayExerciseLogs) });
        const requested = logData.waterGoalAdditionMl;
        const addition = typeof requested === 'number' && Number.isFinite(requested) && requested > 0
          ? Math.min(suggested, Math.floor(requested / 50) * 50) : 0;
        const log: ExerciseLog = {
          ...logData,
          waterCompensation: 0,
          waterGoalAdditionMl: addition,
          waterGoalAdditionVersion: EXERCISE_WATER_PLAN_VERSION,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          timestamp: Date.now(),
        };
        set((state) => {
          const newExerciseLogs = [...state.todayExerciseLogs, log];
          const newGoal = calculateDailyGoalFromState(
            state.baseGoal,
            state.todayBeverageLogs,
            newExerciseLogs,
            state.weatherAdjustmentMl
          );
          return {
            todayExerciseLogs: newExerciseLogs,
            dailyGoal: newGoal,
            ...calculateGoalStatusUpdate(state, state.consumed, newGoal),
          };
        });
        // Root layout reconciles reminders when intake, target or day changes.
      },

      removeExercise: (id) => {
        get().checkAndResetDay();
        set((state) => {
          const newExerciseLogs = state.todayExerciseLogs.filter((l) => l.id !== id);
          const newGoal = calculateDailyGoalFromState(
            state.baseGoal,
            state.todayBeverageLogs,
            newExerciseLogs,
            state.weatherAdjustmentMl
          );
          return {
            todayExerciseLogs: newExerciseLogs,
            dailyGoal: newGoal,
            ...calculateGoalStatusUpdate(state, state.consumed, newGoal),
          };
        });
        // Root layout reconciles reminders when intake, target or day changes.
      },

      recalculateDailyGoal: () => {
        set((state) => {
          const dailyGoal = calculateDailyGoalFromState(
            state.baseGoal,
            state.todayBeverageLogs,
            state.todayExerciseLogs,
            state.weatherAdjustmentMl
          );
          return {
            dailyGoal,
            ...calculateGoalStatusUpdate(state, state.consumed, dailyGoal),
          };
        });
      },

      addCustomCup: (cup) =>
        set((state) => ({
          customCups: [...state.customCups, cup],
        })),

      removeCustomCup: (id) =>
        set((state) => ({
          customCups: state.customCups.filter((c) => c.id !== id),
        })),

      setWeather: (temp, humidity, apparentTemp = temp) => set({
        weatherProvider: null,
        weatherAttribution: null,
        weatherTemp: temp,
        weatherHumidity: humidity,
        weatherApparentTemp: apparentTemp,
        weatherUpdatedAt: Date.now(),
      }),

      applyLocationWeather: (update) => set((state) => {
        const weatherAdjustmentMl = 0;
        const calculatedGoal = calculateDailyGoalFromState(
          state.baseGoal,
          state.todayBeverageLogs,
          state.todayExerciseLogs,
          weatherAdjustmentMl
        );
        const dailyGoal = calculatedGoal;
        const location = {
          ...update.location,
          latitude: Math.round(update.location.latitude * 1000) / 1000,
          longitude: Math.round(update.location.longitude * 1000) / 1000,
        };

        return {
          userProfile: update.city
            ? { ...state.userProfile, city: update.city }
            : state.userProfile,
          lastLocation: location,
          weatherProvider: update.attribution ? 'apple-weather' : null,
          weatherAttribution: update.attribution ?? null,
          weatherTemp: update.temperature,
          weatherHumidity: update.humidity,
          weatherApparentTemp: update.apparentTemperature,
          weatherUpdatedAt: update.weatherObservedAt ?? Date.now(),
          weatherExposurePlan: null,
          weatherAdjustmentMl,
          lastWeatherGoalChangeMl: 0,
          lastWeatherGoalChangeReason: null,
          dailyGoal,
          ...calculateGoalStatusUpdate(state, state.consumed, dailyGoal),
        };
      }),

      setLocationMode: (mode) => set(state => ({ locationMode: mode, locationRevision: state.locationRevision + 1 })),
      setBackgroundLocationEnabled: (_enabled) => set({ backgroundLocationEnabled: false }),
      disableLocationAdaptation: () => set((state) => {
        const dailyGoal = calculateDailyGoalFromState(
          state.baseGoal,
          state.todayBeverageLogs,
          state.todayExerciseLogs,
          0
        );
        return {
          locationMode: 'off',
          locationRevision: state.locationRevision + 1,
          backgroundLocationEnabled: false,
          lastLocation: null,
          weatherProvider: null,
          weatherAttribution: null,
          weatherTemp: null,
          weatherHumidity: null,
          weatherApparentTemp: null,
          weatherUpdatedAt: null,
          weatherExposurePlan: null,
          weatherAdjustmentMl: 0,
          lastWeatherGoalChangeMl: 0,
          lastWeatherGoalChangeReason: null,
          dailyGoal,
          ...calculateGoalStatusUpdate(state, state.consumed, dailyGoal),
        };
      }),

      toggleFocusMode: () => {
        set((state) => ({ focusModeEnabled: !state.focusModeEnabled }));
      },

      setShowQuickAddModal: (show) => set({ showQuickAddModal: show }),

      toggleNotifications: () => {
        set((state) => ({ notificationsEnabled: !state.notificationsEnabled }));
      },

      setNotificationsEnabled: (enabled) => {
        set({ notificationsEnabled: enabled });
      },

      setNotificationFrequency: (freq, customInterval) => {
        set((state) => ({
          notificationFrequency: freq,
          customNotificationInterval: customInterval !== undefined ? customInterval : state.customNotificationInterval,
        }));
      },

      setWeekendReminderSchedule: (schedule) => {
        if (schedule !== null && !isValidWeekendSchedule(schedule)) return;
        set({ weekendReminderSchedule: schedule });
      },
      setReminderSnoozedUntil: timestamp => {
        if (timestamp !== null && (!Number.isFinite(timestamp) || timestamp < 0)) return;
        if (timestamp !== get().reminderSnoozedUntil) set({ reminderSnoozedUntil: timestamp });
      },
      rememberNotificationAction: id => set(state => ({ notificationActionReceipts:
        state.notificationActionReceipts.includes(id) ? state.notificationActionReceipts
          : [...state.notificationActionReceipts, id].slice(-256) })),

      resetAll: () => {
        set({
          unitPreferences: { ...defaultUnitPreferences }, regionalSettings: readDeviceRegion(), waterSaveFeedback: null,
          waterCollection: emptyWaterCollection(),
          isOnboarded: false,
          onboardingStep: 0,
          userProfile: defaultProfile,
          manualFluidGoalMl: null,
          waterHabitGoalMl: null,
          previousPlanBaseGoalMl: undefined,
          legacyFluidDay: undefined,
          legacyFluidStats: undefined,
          waterGoalMl: DEFAULT_WATER_GOAL_ML,
          waterGoalMode: 'calculated',
          planVersion: 3,
          baseGoal: 2000,
          dailyGoal: 2000,
          trackingMode: 'water',
          intakeVersion: undefined,
          consumed: 0,
          todayLogs: [],
          todayBeverageLogs: [],
          todayExerciseLogs: [],
          history: [],
          trackingStartedDate: null,
          waterDataEpoch: newWaterDataEpoch(),
          externalWaterReceipts: [],
          notificationActionReceipts: [],
          lastResetDate: getLogicalDate(),
          weatherProvider: null,
          weatherAttribution: null,
          weatherTemp: null,
          weatherHumidity: null,
          weatherApparentTemp: null,
          weatherUpdatedAt: null,
          weatherExposurePlan: null,
          weatherAdjustmentMl: 0,
          lastWeatherGoalChangeMl: 0,
          lastWeatherGoalChangeReason: null,
          locationMode: 'off',
          locationRevision: 0,
          lastLocation: null,
          backgroundLocationEnabled: false,
          notificationsEnabled: true,
          notificationFrequency: 'normal',
          customNotificationInterval: 1.5,
          weekendReminderSchedule: null,
          reminderSnoozedUntil: null,
          focusModeEnabled: false,
          currentStreak: 0,
          longestStreak: 0,
          longestStreakBeforeToday: 0,
          lastGoalMetDate: null,
          todayGoalMet: false,
          showQuickAddModal: false,
          customCups: defaultCups,
        });
      },

      resetWaterData: () => {
        set((state) => ({
          waterSaveFeedback: null,
          waterCollection: emptyWaterCollection(),
          trackingMode: 'water',
          intakeVersion: undefined,
          consumed: 0,
          todayLogs: [],
          todayBeverageLogs: [],
          todayExerciseLogs: [],
          history: [],
          trackingStartedDate: state.isOnboarded ? getLogicalDate() : null,
          waterDataEpoch: newWaterDataEpoch(),
          externalWaterReceipts: [],
          notificationActionReceipts: [],
          lastResetDate: getLogicalDate(),
          dailyGoal: calculateDailyGoalFromState(
            state.baseGoal,
            [],
            [],
            state.weatherAdjustmentMl
          ),
          currentStreak: 0,
          longestStreak: 0,
          longestStreakBeforeToday: 0,
          lastGoalMetDate: null,
          todayGoalMet: false,
        }));
        // Root layout reconciles reminders when intake, target or day changes.
      },
    }),
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      migrate: (persisted, version) => {
        const state = persisted as Partial<AppState>;
        if (version >= 5) return state;
        if (version === 4) return { ...state,
          todayExerciseLogs: state.todayExerciseLogs?.map(log => ({ ...log, waterGoalAdditionMl: 0, waterGoalAdditionVersion: undefined })) };
        // V3 targets were explicitly selected: preserve them. Earlier automatic
        // profiles regain their calculated target without changing water records.
        if (version === 3) return { ...state, waterGoalMode: 'manual' };
        const history = state.history ?? [];
        const personalGoal = state.userProfile ? estimatePersonalWaterGoal(state.userProfile) : 0;
        const calculated = personalGoal > 0 && state.manualFluidGoalMl == null && state.waterHabitGoalMl == null;
        const goal = calculated ? personalGoal : waterGoalForUpgrade(state);
        const consumed = recordedWaterMl({ consumed: state.consumed,
          logs: state.todayLogs, intakeVersion: version < 1 ? undefined : 1 });
        const today = getLogicalDate();
        const storedDay = state.lastResetDate ?? today;
        const todayGoalMet = goal > 0 && consumed >= goal;
        const currentStreak = recalculateStreakFromHistory(history, todayGoalMet, storedDay);
        let longestStreak = currentStreak;
        for (const record of history) {
          longestStreak = Math.max(longestStreak, recalculateStreakFromHistory(history,
            record.goal > 0 && recordedWaterMl(record) >= record.goal, record.date));
        }
        return { ...state, trackingMode: 'water', planVersion: 3, intakeVersion: undefined,
          waterGoalMode: calculated ? 'calculated' : 'manual',
          waterGoalMl: goal, baseGoal: goal, dailyGoal: goal, consumed, todayGoalMet,
          currentStreak: version < 1 ? state.currentStreak ?? currentStreak : currentStreak,
          longestStreak: version < 1 ? Math.max(state.longestStreak ?? 0, longestStreak) : longestStreak,
          lastGoalMetDate: todayGoalMet ? storedDay : findLatestGoalMetDate(history),
          legacyFluidStats: version >= 1 ? { currentStreak: state.currentStreak ?? 0,
            longestStreak: state.longestStreak ?? 0, lastGoalMetDate: state.lastGoalMetDate ?? null } : undefined,
          legacyFluidDay: version >= 1 && state.lastResetDate ? { date: state.lastResetDate,
            consumed: state.consumed ?? 0, goal: state.dailyGoal ?? 0, baseGoal: state.baseGoal ?? 0 } : undefined,
          backgroundLocationEnabled: false, weatherExposurePlan: null, weatherAdjustmentMl: 0,
          lastWeatherGoalChangeMl: 0, lastWeatherGoalChangeReason: null };
      },
      storage: createJSONStorage(() => zustandStorage),
      merge: (persisted, current) => {
        const saved = persisted as Partial<AppState> | undefined;
        const merged = { ...current, ...saved };
        // Never relabel cached observations from a previous provider as Apple
        // Weather. Preserve all location choices and water/exercise history.
        const weatherCache = saved?.weatherProvider === 'apple-weather' && isWeatherAttribution(saved.weatherAttribution)
          ? {} : { weatherProvider: null, weatherAttribution: null, weatherTemp: null,
            weatherHumidity: null, weatherApparentTemp: null, weatherUpdatedAt: null,
            weatherExposurePlan: null, weatherAdjustmentMl: 0,
            lastWeatherGoalChangeMl: 0, lastWeatherGoalChangeReason: null };
        const todayExerciseLogs = canEstimateExerciseWater(merged.userProfile) && merged.baseGoal > 0 ? merged.todayExerciseLogs
          : merged.todayExerciseLogs.map(log => ({ ...log, waterGoalAdditionMl: 0 }));
        return { ...merged, ...weatherCache, hasHydrated: false,
          unitPreferences: normalizeUnitPreferences(saved?.unitPreferences), regionalSettings: readDeviceRegion(), waterSaveFeedback: null,
          waterCollection: normalizeWaterCollection(saved?.waterCollection, getLogicalDate()),
          trackingStartedDate: merged.isOnboarded || merged.history.length > 0
            ? trackingStartDate(merged.history, merged.lastResetDate, saved?.trackingStartedDate) : null,
          todayExerciseLogs,
          dailyGoal: calculateDailyGoalFromState(merged.baseGoal, [], todayExerciseLogs, 0),
          longestStreakBeforeToday: saved?.longestStreakBeforeToday ?? saved?.longestStreak ?? 0 };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return;
        useAppStore.setState({ hasHydrated: true });
        if (state) {
          // Rehydration has finished, now we can safely check and reset the day
          setTimeout(() => {
            state.checkAndResetDay();
          }, 0);
        }
      },
    }
  )
);

export async function ensureAppStoreHydrated(): Promise<void> {
  if (!useAppStore.persist.hasHydrated()) {
    await useAppStore.persist.rehydrate();
  }
  if (!useAppStore.persist.hasHydrated()) throw new Error('App data could not be read.');
}

/** Ensures background task state is on disk before the OS suspends JS. */
export async function flushAppStore(): Promise<void> {
  await zustandStorage.setItem(
    STORE_KEY,
    JSON.stringify({ state: useAppStore.getState(), version: STORE_VERSION })
  );
  await storageHealth.flush(STORE_KEY);
}
