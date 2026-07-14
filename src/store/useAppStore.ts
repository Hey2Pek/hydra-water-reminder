import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '../db/storage';
import { NotificationManager } from '../core/notifications/notificationManager';

// ─── Utilities ──────────────────────────────────────────────
export const getLogicalDate = (): string => {
  const now = new Date();
  const CUTOFF_HOUR = 4; // Gün dönümü sınırı gece 04:00
  if (now.getHours() < CUTOFF_HOUR) {
    now.setDate(now.getDate() - 1);
  }
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// ─── Types ──────────────────────────────────────────────────
export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type SweatLevel = 'low' | 'moderate' | 'heavy';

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

  // Preferences
  notificationsEnabled: boolean;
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

  setWeather: (temp: number, humidity: number) => void;
  toggleFocusMode: () => void;
  toggleNotifications: () => void;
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

// ─── Store ──────────────────────────────────────────────────
export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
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

      notificationsEnabled: true,
      focusModeEnabled: false,

      // ─── Action Implementations ─────────────────────
      setOnboarded: (status) => set({ isOnboarded: status }),
      setOnboardingStep: (step) => set({ onboardingStep: step }),

      updateProfile: (profile) => {
        set((state) => ({
          userProfile: { ...state.userProfile, ...profile },
        }));
        // Reschedule: wake/sleep times may have changed
        NotificationManager.scheduleDailyReminders();
      },

      addWater: (amount) => {
        const log: WaterLog = {
          id: Date.now().toString(),
          amount,
          timestamp: Date.now(),
        };
        set((state) => {
          const newConsumed = state.consumed + amount;
          const goalJustMet = !state.todayGoalMet && newConsumed >= state.dailyGoal;
          const today = getLogicalDate();

          if (goalJustMet) {
            const newStreak = state.currentStreak + 1;
            return {
              consumed: newConsumed,
              todayLogs: [...state.todayLogs, log],
              todayGoalMet: true,
              lastGoalMetDate: today,
              currentStreak: newStreak,
              longestStreak: Math.max(state.longestStreak, newStreak),
            };
          }

          return {
            consumed: newConsumed,
            todayLogs: [...state.todayLogs, log],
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
          dailyGoal: prev.baseGoal, // Reset to base goal for new day
          history: [...prev.history.slice(-30), record], // keep 30 days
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
          console.log(`[AppStore] Day changed: ${lastDate} → ${today}. Resetting daily data.`);

          // ─── Streak logic ─────────────────────
          // If yesterday's goal was NOT met, break the streak
          const streakUpdate = state.todayGoalMet
            ? {} // goal was met yesterday, streak already incremented in addWater
            : { currentStreak: 0 }; // goal not met, reset streak

          // Archive yesterday's data only if there was actual consumption
          if (state.consumed > 0 || state.todayLogs.length > 0) {
            const record: DailyRecord = {
              date: lastDate,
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
              dailyGoal: prev.baseGoal, // Reset to base goal for new day
              history: [...prev.history.slice(-30), record],
              todayGoalMet: false,
              ...streakUpdate,
            }));
          } else {
            set({
              consumed: 0,
              todayLogs: [],
              todayBeverageLogs: [],
              todayExerciseLogs: [],
              lastResetDate: today,
              dailyGoal: state.baseGoal,
              todayGoalMet: false,
              ...streakUpdate,
            });
          }
          // No reschedule needed — daily triggers repeat automatically
        }
      },

      setDailyGoal: (goal) => set({ dailyGoal: goal }),
      setBaseGoal: (goal) => set({ baseGoal: goal }),

      // ─── Beverage Actions ─────────────────────────
      addBeverage: (logData) => {
        const log: BeverageLog = {
          ...logData,
          id: Date.now().toString(),
          timestamp: Date.now(),
        };
        set((state) => {
          const newBeverageLogs = [...state.todayBeverageLogs, log];
          const totalBeverageComp = calculateTotalBeverageCompensation(newBeverageLogs);
          const totalExerciseComp = calculateTotalExerciseCompensation(state.todayExerciseLogs);
          const newGoal = state.baseGoal + totalBeverageComp + totalExerciseComp;
          return {
            todayBeverageLogs: newBeverageLogs,
            dailyGoal: newGoal,
          };
        });
        // No reschedule needed — daily triggers repeat automatically
      },

      removeBeverage: (id) => {
        set((state) => {
          const newBeverageLogs = state.todayBeverageLogs.filter((l) => l.id !== id);
          const totalBeverageComp = calculateTotalBeverageCompensation(newBeverageLogs);
          const totalExerciseComp = calculateTotalExerciseCompensation(state.todayExerciseLogs);
          const newGoal = state.baseGoal + totalBeverageComp + totalExerciseComp;
          return {
            todayBeverageLogs: newBeverageLogs,
            dailyGoal: newGoal,
          };
        });
        // No reschedule needed — daily triggers repeat automatically
      },

      // ─── Exercise Actions ─────────────────────────
      addExercise: (logData) => {
        const log: ExerciseLog = {
          ...logData,
          id: Date.now().toString(),
          timestamp: Date.now(),
        };
        set((state) => {
          const newExerciseLogs = [...state.todayExerciseLogs, log];
          const totalBeverageComp = calculateTotalBeverageCompensation(state.todayBeverageLogs);
          const totalExerciseComp = calculateTotalExerciseCompensation(newExerciseLogs);
          const newGoal = state.baseGoal + totalBeverageComp + totalExerciseComp;
          return {
            todayExerciseLogs: newExerciseLogs,
            dailyGoal: newGoal,
          };
        });
        // No reschedule needed — daily triggers repeat automatically
      },

      removeExercise: (id) => {
        set((state) => {
          const newExerciseLogs = state.todayExerciseLogs.filter((l) => l.id !== id);
          const totalBeverageComp = calculateTotalBeverageCompensation(state.todayBeverageLogs);
          const totalExerciseComp = calculateTotalExerciseCompensation(newExerciseLogs);
          const newGoal = state.baseGoal + totalBeverageComp + totalExerciseComp;
          return {
            todayExerciseLogs: newExerciseLogs,
            dailyGoal: newGoal,
          };
        });
        // No reschedule needed — daily triggers repeat automatically
      },

      recalculateDailyGoal: () => {
        set((state) => {
          const totalBeverageComp = calculateTotalBeverageCompensation(state.todayBeverageLogs);
          const totalExerciseComp = calculateTotalExerciseCompensation(state.todayExerciseLogs);
          return {
            dailyGoal: state.baseGoal + totalBeverageComp + totalExerciseComp,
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

      setWeather: (temp, humidity) =>
        set({ weatherTemp: temp, weatherHumidity: humidity }),

      toggleFocusMode: () => {
        set((state) => ({ focusModeEnabled: !state.focusModeEnabled }));
        // Reschedule: focus mode toggled
        NotificationManager.scheduleDailyReminders();
      },

      setShowQuickAddModal: (show) => set({ showQuickAddModal: show }),

      toggleNotifications: () => {
        const current = get().notificationsEnabled;
        set({ notificationsEnabled: !current });
        if (!current) {
          // Re-enabling: schedule reminders
          NotificationManager.scheduleDailyReminders();
        } else {
          // Disabling: cancel all scheduled notifications
          NotificationManager.cancelAll();
        }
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
          notificationsEnabled: true,
          focusModeEnabled: false,
          currentStreak: 0,
          longestStreak: 0,
          lastGoalMetDate: null,
          todayGoalMet: false,
          showQuickAddModal: false,
        });
        // Reschedule with default profile
        NotificationManager.scheduleDailyReminders();
      },

      resetWaterData: () => {
        set((state) => ({
          consumed: 0,
          todayLogs: [],
          todayBeverageLogs: [],
          todayExerciseLogs: [],
          history: [],
          lastResetDate: getLogicalDate(),
          dailyGoal: state.baseGoal,
          currentStreak: 0,
          longestStreak: 0,
          lastGoalMetDate: null,
          todayGoalMet: false,
        }));
        // No reschedule needed — daily triggers remain active
      },
    }),
    {
      name: 'hydra-app-storage',
      storage: createJSONStorage(() => zustandStorage),
      onRehydrateStorage: () => (state) => {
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
