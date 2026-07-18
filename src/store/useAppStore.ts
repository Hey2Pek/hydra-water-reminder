import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '../db/storage';
import type { WeatherExposurePlan } from '../core/ai/weatherExposureEngine';
import type {
  ExerciseCalculationBreakdown,
  ExerciseDistanceUnit,
  ExerciseIntensity,
} from '../core/ai/exercise-hydration-engine';

// ─── Utilities ──────────────────────────────────────────────
const CUTOFF_HOUR = 4; // Gün dönümü sınırı gece 04:00
const STORE_KEY = 'hydra-app-storage';
const STORE_VERSION = 0;

export const getLogicalDate = (): string => {
  const now = new Date();
  if (now.getHours() < CUTOFF_HOUR) {
    now.setDate(now.getDate() - 1);
  }
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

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
  temperature: number;
  humidity: number;
  apparentTemperature: number;
  plan?: WeatherExposurePlan;
}

export interface UserProfile {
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
  id: string;
  amount: number;               // ml
  timestamp: number;            // Date.now()
}

export interface BeverageLog {
  id: string;
  beverageId: string;           // beverageCatalog'daki id
  beverageName: string;
  emoji: string;
  quantity: number;             // kaç porsiyon
  waterCompensation: number;    // toplam ek su ihtiyacı (ml)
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
  waterCompensation: number;    // toplam ek su ihtiyacı (ml)
  timestamp: number;
}

export interface CustomCup {
  id: string;
  name: string;
  amount: number;               // ml
}

export interface DailyRecord {
  date: string;                 // "YYYY-MM-DD"
  consumed: number;             // ml
  goal: number;                 // ml (o günkü dinamik hedef)
  baseGoal: number;             // ml (profil bazlı baz hedef)
  logs: WaterLog[];
  beverageLogs: BeverageLog[];
  exerciseLogs: ExerciseLog[];
}

// ─── State Interface ────────────────────────────────────────
interface AppState {
  hasHydrated: boolean;

  // Onboarding
  isOnboarded: boolean;
  onboardingStep: number;

  // User data
  userProfile: UserProfile;

  // Hydration tracking
  baseGoal: number;             // Profil bazlı sabit baz hedef
  dailyGoal: number;            // Dinamik günlük hedef (baseGoal + kompansasyonlar)
  consumed: number;
  todayLogs: WaterLog[];
  todayBeverageLogs: BeverageLog[];
  todayExerciseLogs: ExerciseLog[];
  history: DailyRecord[];
  lastResetDate: string;        // "YYYY-MM-DD" — tracks when data was last reset

  // Streak tracking
  currentStreak: number;        // Mevcut seri sayısı
  longestStreak: number;        // En uzun seri
  lastGoalMetDate: string | null; // Hedefe en son ulaşılan tarih (YYYY-MM-DD)
  todayGoalMet: boolean;        // Bugün hedefe ulaşıldı mı?

  // Quick-add modal (shared for tab bar + button)
  showQuickAddModal: boolean;

  // Custom cups
  customCups: CustomCup[];

  // Weather context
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
  lastLocation: StoredLocation | null;
  backgroundLocationEnabled: boolean;

  // Preferences
  notificationsEnabled: boolean;
  notificationFrequency: NotificationFrequency;
  customNotificationInterval: number; // in hours
  focusModeEnabled: boolean;

  // ─── Actions ──────────────────────────────────────
  setOnboarded: (status: boolean) => void;
  setOnboardingStep: (step: number) => void;
  updateProfile: (profile: Partial<UserProfile>) => void;

  addWater: (amount: number) => void;
  resetDaily: () => void;
  checkAndResetDay: () => void;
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

// ─── Helper: Calculate total compensations ──────────────────
function calculateTotalBeverageCompensation(logs: BeverageLog[]): number {
  return logs.reduce((sum, log) => sum + log.waterCompensation, 0);
}

function calculateTotalExerciseCompensation(logs: ExerciseLog[]): number {
  return logs.reduce((sum, log) => sum + log.waterCompensation, 0);
}

function calculateDailyGoalFromState(
  baseGoal: number,
  beverageLogs: BeverageLog[],
  exerciseLogs: ExerciseLog[],
  weatherAdjustmentMl: number
): number {
  return Math.round(baseGoal
    + calculateTotalBeverageCompensation(beverageLogs)
    + calculateTotalExerciseCompensation(exerciseLogs)
    + Math.max(0, weatherAdjustmentMl));
}

function upsertHistoryRecord(history: DailyRecord[], record: DailyRecord): DailyRecord[] {
  const withoutSameDate = history.filter((item) => item.date !== record.date);
  return [...withoutSameDate.slice(-29), record];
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
    if (yesterdayRecord && yesterdayRecord.consumed >= yesterdayRecord.goal) {
      streak = 1;
      checkDate = getPreviousDate(checkDate);
    } else {
      return 0;
    }
  }

  // Geriye doğru ardışık günleri say
  while (true) {
    const record = history.find(h => h.date === checkDate);
    if (record && record.consumed >= record.goal) {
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
    .filter((record) => record.consumed >= record.goal)
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  return latest?.date ?? null;
}

function calculateGoalStatusUpdate(
  state: Pick<
    AppState,
    'todayGoalMet' | 'lastGoalMetDate' | 'currentStreak' | 'longestStreak' | 'history'
  >,
  consumed: number,
  goal: number
): Partial<Pick<AppState, 'todayGoalMet' | 'lastGoalMetDate' | 'currentStreak' | 'longestStreak'>> {
  const isGoalMet = consumed >= goal;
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
      longestStreak: Math.max(state.longestStreak, newStreak),
    };
  }

  return {
    todayGoalMet: false,
    lastGoalMetDate: findLatestGoalMetDate(state.history),
    currentStreak: recalculateStreakFromHistory(state.history, false, today),
  };
}

// ─── Store ──────────────────────────────────────────────────
export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      isOnboarded: false,
      onboardingStep: 0,

      userProfile: defaultProfile,

      baseGoal: 2000,
      dailyGoal: 2000,
      consumed: 0,
      todayLogs: [],
      todayBeverageLogs: [],
      todayExerciseLogs: [],
      history: [],
      lastResetDate: getLogicalDate(),

      // Streak defaults
      currentStreak: 0,
      longestStreak: 0,
      lastGoalMetDate: null,
      todayGoalMet: false,

      // Quick-add modal
      showQuickAddModal: false,

      customCups: defaultCups,

      weatherTemp: null,
      weatherHumidity: null,
      weatherApparentTemp: null,
      weatherUpdatedAt: null,
      weatherExposurePlan: null,
      weatherAdjustmentMl: 0,
      lastWeatherGoalChangeMl: 0,
      lastWeatherGoalChangeReason: null,

      locationMode: 'off',
      lastLocation: null,
      backgroundLocationEnabled: false,

      notificationsEnabled: true,
      notificationFrequency: 'normal',
      customNotificationInterval: 1.5,
      focusModeEnabled: false,

      // ─── Action Implementations ─────────────────────
      setOnboarded: (status) => set({ isOnboarded: status }),
      setOnboardingStep: (step) => set({ onboardingStep: step }),

      updateProfile: (profile) => {
        set((state) => ({
          userProfile: { ...state.userProfile, ...profile },
        }));
      },

      addWater: (amount) => {
        if (!Number.isFinite(amount) || amount <= 0) return;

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
        // No reschedule needed — daily triggers repeat automatically
      },

      resetDaily: () => {
        const state = get();
        const today = getLogicalDate();
        const record: DailyRecord = {
          date: today,
          consumed: state.consumed,
          goal: state.dailyGoal,
          baseGoal: state.baseGoal,
          logs: state.todayLogs,
          beverageLogs: state.todayBeverageLogs,
          exerciseLogs: state.todayExerciseLogs,
        };
        set((prev) => ({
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
        }));
        // No reschedule needed — daily triggers repeat automatically
      },

      checkAndResetDay: () => {
        const state = get();
        const today = getLogicalDate();
        const lastDate = state.lastResetDate;

        // If lastResetDate is missing (first run) just set it
        if (!lastDate) {
          set({ lastResetDate: today });
          return;
        }

        // If the stored date is different from today, archive and reset
        if (lastDate !== today) {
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
              const verifiedStreak = recalculateStreakFromHistory(newHistory, false, today);
              return {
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
                history: newHistory,
                todayGoalMet: false,
                currentStreak: verifiedStreak,
              };
            });
          } else {
            // Hiç veri yoksa da streak'i history'den doğrula
            const verifiedStreak = recalculateStreakFromHistory(state.history, false, today);
            set({
              consumed: 0,
              todayLogs: [],
              todayBeverageLogs: [],
              todayExerciseLogs: [],
              lastResetDate: today,
              dailyGoal: calculateDailyGoalFromState(
                state.baseGoal,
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
              currentStreak: verifiedStreak,
            });
          }
          // No reschedule needed — daily triggers repeat automatically
        }
      },

      setDailyGoal: (goal) => set((state) => ({
        dailyGoal: goal,
        ...calculateGoalStatusUpdate(state, state.consumed, goal),
      })),
      setBaseGoal: (goal) => set((state) => {
        const dailyGoal = calculateDailyGoalFromState(
          goal,
          state.todayBeverageLogs,
          state.todayExerciseLogs,
          state.weatherAdjustmentMl
        );
        return {
          baseGoal: goal,
          dailyGoal,
          ...calculateGoalStatusUpdate(state, state.consumed, dailyGoal),
        };
      }),

      // ─── Beverage Actions ─────────────────────────
      addBeverage: (logData) => {
        const log: BeverageLog = {
          ...logData,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          timestamp: Date.now(),
        };
        set((state) => {
          const newBeverageLogs = [...state.todayBeverageLogs, log];
          const newGoal = calculateDailyGoalFromState(
            state.baseGoal,
            newBeverageLogs,
            state.todayExerciseLogs,
            state.weatherAdjustmentMl
          );
          return {
            todayBeverageLogs: newBeverageLogs,
            dailyGoal: newGoal,
            ...calculateGoalStatusUpdate(state, state.consumed, newGoal),
          };
        });
        // No reschedule needed — daily triggers repeat automatically
      },

      removeBeverage: (id) => {
        set((state) => {
          const newBeverageLogs = state.todayBeverageLogs.filter((l) => l.id !== id);
          const newGoal = calculateDailyGoalFromState(
            state.baseGoal,
            newBeverageLogs,
            state.todayExerciseLogs,
            state.weatherAdjustmentMl
          );
          return {
            todayBeverageLogs: newBeverageLogs,
            dailyGoal: newGoal,
            ...calculateGoalStatusUpdate(state, state.consumed, newGoal),
          };
        });
        // No reschedule needed — daily triggers repeat automatically
      },

      // ─── Exercise Actions ─────────────────────────
      addExercise: (logData) => {
        const log: ExerciseLog = {
          ...logData,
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
        // No reschedule needed — daily triggers repeat automatically
      },

      removeExercise: (id) => {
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
        // No reschedule needed — daily triggers repeat automatically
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
        weatherTemp: temp,
        weatherHumidity: humidity,
        weatherApparentTemp: apparentTemp,
        weatherUpdatedAt: Date.now(),
      }),

      applyLocationWeather: (update) => set((state) => {
        const weatherAdjustmentMl = update.plan?.adjustmentMl ?? state.weatherAdjustmentMl;
        const calculatedGoal = calculateDailyGoalFromState(
          state.baseGoal,
          state.todayBeverageLogs,
          state.todayExerciseLogs,
          weatherAdjustmentMl
        );
        const dailyGoal = Math.max(state.consumed, calculatedGoal);
        const shouldUpdateAnchor = Boolean(update.plan) || state.lastLocation === null;
        const location = {
          ...update.location,
          latitude: Math.round(update.location.latitude * 1000) / 1000,
          longitude: Math.round(update.location.longitude * 1000) / 1000,
        };

        return {
          userProfile: update.city
            ? { ...state.userProfile, city: update.city }
            : state.userProfile,
          lastLocation: shouldUpdateAnchor ? location : state.lastLocation,
          weatherTemp: update.temperature,
          weatherHumidity: update.humidity,
          weatherApparentTemp: update.apparentTemperature,
          weatherUpdatedAt: Date.now(),
          weatherExposurePlan: update.plan ?? state.weatherExposurePlan,
          weatherAdjustmentMl,
          lastWeatherGoalChangeMl: update.plan?.revisionDeltaMl ?? 0,
          lastWeatherGoalChangeReason: update.plan?.revisionReason ?? state.lastWeatherGoalChangeReason,
          dailyGoal,
          ...calculateGoalStatusUpdate(state, state.consumed, dailyGoal),
        };
      }),

      setLocationMode: (mode) => set({ locationMode: mode }),
      setBackgroundLocationEnabled: (enabled) => set({ backgroundLocationEnabled: enabled }),
      disableLocationAdaptation: () => set((state) => {
        const dailyGoal = calculateDailyGoalFromState(
          state.baseGoal,
          state.todayBeverageLogs,
          state.todayExerciseLogs,
          0
        );
        return {
          locationMode: 'off',
          backgroundLocationEnabled: false,
          lastLocation: null,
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

      resetAll: () => {
        set({
          isOnboarded: false,
          onboardingStep: 0,
          userProfile: defaultProfile,
          baseGoal: 2000,
          dailyGoal: 2000,
          consumed: 0,
          todayLogs: [],
          todayBeverageLogs: [],
          todayExerciseLogs: [],
          history: [],
          lastResetDate: getLogicalDate(),
          weatherTemp: null,
          weatherHumidity: null,
          weatherApparentTemp: null,
          weatherUpdatedAt: null,
          weatherExposurePlan: null,
          weatherAdjustmentMl: 0,
          lastWeatherGoalChangeMl: 0,
          lastWeatherGoalChangeReason: null,
          locationMode: 'off',
          lastLocation: null,
          backgroundLocationEnabled: false,
          notificationsEnabled: true,
          notificationFrequency: 'normal',
          customNotificationInterval: 1.5,
          focusModeEnabled: false,
          currentStreak: 0,
          longestStreak: 0,
          lastGoalMetDate: null,
          todayGoalMet: false,
          showQuickAddModal: false,
          customCups: defaultCups,
        });
      },

      resetWaterData: () => {
        set((state) => ({
          consumed: 0,
          todayLogs: [],
          todayBeverageLogs: [],
          todayExerciseLogs: [],
          history: [],
          lastResetDate: getLogicalDate(),
          dailyGoal: calculateDailyGoalFromState(
            state.baseGoal,
            [],
            [],
            state.weatherAdjustmentMl
          ),
          currentStreak: 0,
          longestStreak: 0,
          lastGoalMetDate: null,
          todayGoalMet: false,
        }));
        // No reschedule needed — daily triggers remain active
      },
    }),
    {
      name: STORE_KEY,
      storage: createJSONStorage(() => zustandStorage),
      onRehydrateStorage: () => (state) => {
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
}

/** Ensures background task state is on disk before the OS suspends JS. */
export async function flushAppStore(): Promise<void> {
  await zustandStorage.setItem(
    STORE_KEY,
    JSON.stringify({ state: useAppStore.getState(), version: STORE_VERSION })
  );
}
