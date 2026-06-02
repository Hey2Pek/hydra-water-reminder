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
  exerciseDuration: number;     // minutes per day
  sweatLevel: SweatLevel;
  caffeineIntake: number;       // cups per day
  alcoholIntake: number;        // drinks per day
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

export interface CustomCup {
  id: string;
  name: string;
  amount: number;               // ml
}

export interface DailyRecord {
  date: string;                 // "YYYY-MM-DD"
  consumed: number;             // ml
  goal: number;                 // ml
  logs: WaterLog[];
}

// ─── State Interface ────────────────────────────────────────
interface AppState {
  // Onboarding
  isOnboarded: boolean;
  onboardingStep: number;

  // User data
  userProfile: UserProfile;

  // Hydration tracking
  dailyGoal: number;
  consumed: number;
  todayLogs: WaterLog[];
  history: DailyRecord[];
  lastResetDate: string; // "YYYY-MM-DD" — tracks when data was last reset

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

  addCustomCup: (cup: CustomCup) => void;
  removeCustomCup: (id: string) => void;

  setWeather: (temp: number, humidity: number) => void;
  toggleFocusMode: () => void;
  toggleNotifications: () => void;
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

// ─── Store ──────────────────────────────────────────────────
export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      isOnboarded: false,
      onboardingStep: 0,

      userProfile: defaultProfile,

      dailyGoal: 2000,
      consumed: 0,
      todayLogs: [],
      history: [],
      lastResetDate: getLogicalDate(),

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
        NotificationManager.scheduleNextReminder();
      },

      addWater: (amount) => {
        const log: WaterLog = {
          id: Date.now().toString(),
          amount,
          timestamp: Date.now(),
        };
        set((state) => ({
          consumed: state.consumed + amount,
          todayLogs: [...state.todayLogs, log],
        }));
        // Update notification schedule
        NotificationManager.scheduleNextReminder();
      },

      resetDaily: () => {
        const state = get();
        const today = getLogicalDate();
        const record: DailyRecord = {
          date: today,
          consumed: state.consumed,
          goal: state.dailyGoal,
          logs: state.todayLogs,
        };
        set((prev) => ({
          consumed: 0,
          todayLogs: [],
          lastResetDate: today,
          history: [...prev.history.slice(-30), record], // keep 30 days
        }));
        // Update notification schedule for the new day
        NotificationManager.scheduleNextReminder();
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
          // Archive yesterday's data only if there was actual consumption
          if (state.consumed > 0 || state.todayLogs.length > 0) {
            const record: DailyRecord = {
              date: lastDate,
              consumed: state.consumed,
              goal: state.dailyGoal,
              logs: state.todayLogs,
            };
            set((prev) => ({
              consumed: 0,
              todayLogs: [],
              lastResetDate: today,
              history: [...prev.history.slice(-30), record],
            }));
          } else {
            set({ consumed: 0, todayLogs: [], lastResetDate: today });
          }
          // Reschedule notifications for the new day
          NotificationManager.scheduleNextReminder();
        }
      },

      setDailyGoal: (goal) => set({ dailyGoal: goal }),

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
        // Instantly reschedule or clear notifications
        NotificationManager.scheduleNextReminder();
      },

      toggleNotifications: () => {
        const current = get().notificationsEnabled;
        set({ notificationsEnabled: !current });
        if (!current) {
          // Re-enabling: schedule reminders
          NotificationManager.scheduleNextReminder();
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
          dailyGoal: 2000,
          consumed: 0,
          todayLogs: [],
          history: [],
          lastResetDate: getLogicalDate(),
          weatherTemp: null,
          weatherHumidity: null,
          notificationsEnabled: true,
          focusModeEnabled: false,
        });
        // Clear all reminders
        NotificationManager.scheduleNextReminder();
      },

      resetWaterData: () => {
        set({
          consumed: 0,
          todayLogs: [],
          history: [],
          lastResetDate: getLogicalDate(),
        });
        // Clear all reminders
        NotificationManager.scheduleNextReminder();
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
