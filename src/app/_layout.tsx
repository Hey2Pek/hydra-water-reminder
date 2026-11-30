import { StatusBar } from 'expo-status-bar';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QuickAddBridge } from '../components/quick-add-bridge';
import { WidgetSyncBridge } from '../components/widget-sync-bridge';
import { WaterCollectionBridge } from '../components/water-collection-bridge';
import { WaterSavedFeedback } from '../components/water-saved-feedback';
import { useAppStore } from '../store/useAppStore';
import { colors } from '../design-system/theme/colors';
import { LiquidGlassProvider, useLiquidGlass } from '../components/ui/liquid-glass';
import { useCallback, useEffect, useRef } from 'react';
import { AppState, Pressable, Text, View, type AppStateStatus } from 'react-native';
import { StorageStatus, useStorageHealth } from '../components/storage-status';
import { storageHealth } from '../db/storage';
import { NotificationManager } from '../core/notifications/notificationManager';
import { refreshStoredLocation } from '../core/location/locationService';
import { disableBackgroundLocationTracking } from '../core/location/locationTasks';
import { useLanguage, useLanguageStore, useDeviceLanguageSync, t } from '../i18n';

const WEATHER_REFRESH_INTERVAL = 60 * 60 * 1000;
// A cold deep link must keep the normal tab UI behind every entry sheet.
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  return <LiquidGlassProvider><StatusBar style="dark" /><RootNavigator /></LiquidGlassProvider>;
}

function RootNavigator() {
  const storageIssues = useStorageHealth();
  const readFailed = Object.values(storageIssues).includes('read');
  const retryReads = async () => {
    if (storageHealth.getSnapshot()['hydra-app-storage'] === 'read') await useAppStore.persist.rehydrate();
    if (storageHealth.getSnapshot()['hydra-language'] === 'read') await useLanguageStore.persist.rehydrate();
  };
  const glass = useLiquidGlass();
  const language = useLanguage();
  const languageHydrated = useLanguageStore((state) => state.hydrated);
  useDeviceLanguageSync();
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  useEffect(() => { if (hasHydrated) useAppStore.getState().refreshRegionalSettings(); }, [hasHydrated]);
  const isOnboarded = useAppStore((state) => state.isOnboarded);
  const checkAndResetDay = useAppStore((state) => state.checkAndResetDay);
  const locationMode = useAppStore((state) => state.locationMode);
  const weatherUpdatedAt = useAppStore((state) => state.weatherUpdatedAt);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);
  const notificationFrequency = useAppStore((state) => state.notificationFrequency);
  const customNotificationInterval = useAppStore((state) => state.customNotificationInterval);
  const weekendReminderSchedule = useAppStore((state) => state.weekendReminderSchedule);
  const unitPreferences = useAppStore((state) => state.unitPreferences);
  const regionalSettings = useAppStore((state) => state.regionalSettings);
  const reminderSnoozedUntil = useAppStore((state) => state.reminderSnoozedUntil);
  const waterDataEpoch = useAppStore((state) => state.waterDataEpoch);
  const focusModeEnabled = useAppStore((state) => state.focusModeEnabled);
  const wakeUpTime = useAppStore((state) => state.userProfile.wakeUpTime);
  const bedTime = useAppStore((state) => state.userProfile.bedTime);
  const consumed = useAppStore((state) => state.consumed);
  const dailyGoal = useAppStore((state) => state.dailyGoal);
  const lastResetDate = useAppStore((state) => state.lastResetDate);
  const segments = useSegments();
  const router = useRouter();
  const appState = useRef(AppState.currentState);

  const refreshHydrationContext = useCallback(async (signal?: AbortSignal) => {
    if (locationMode === 'off') return;

    try {
      await refreshStoredLocation(signal);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.warn('[RootLayout] Location/weather refresh failed:', error);
    }
  }, [locationMode]);

  useEffect(() => {
    if (!hasHydrated || !isOnboarded) return;
    const controller = new AbortController();
    refreshHydrationContext(controller.signal);
    return () => controller.abort();
  }, [hasHydrated, isOnboarded, refreshHydrationContext]);

  useEffect(() => {
    if (!hasHydrated) return;
    disableBackgroundLocationTracking().catch((error) => {
      console.warn('[RootLayout] Background location setup failed:', error);
    });
  }, [hasHydrated]);

  // ── Initialize notifications & check for day change on mount ──
  useEffect(() => {
    if (!languageHydrated || !hasHydrated) return;
    NotificationManager.init();
    // Check if we need to reset daily data (e.g. app wasn't opened since yesterday)
    checkAndResetDay();
  }, [checkAndResetDay, hasHydrated, languageHydrated, language]);

  useEffect(() => {
    if (!hasHydrated || !languageHydrated) return;

    // NotificationManager reads the latest store snapshot. Keeping this
    // side-effect at the app boundary avoids a store <-> service cycle.
    const timer = setTimeout(() => {
      NotificationManager.scheduleDailyReminders();
    }, 100);

    return () => clearTimeout(timer);
  }, [
    bedTime,
    consumed,
    dailyGoal,
    lastResetDate,
    language,
    languageHydrated,
    customNotificationInterval,
    weekendReminderSchedule,
    unitPreferences, regionalSettings,
    reminderSnoozedUntil,
    waterDataEpoch,
    focusModeEnabled,
    hasHydrated,
    isOnboarded,
    notificationFrequency,
    notificationsEnabled,
    wakeUpTime,
  ]);

  // ── Listen for app returning from background ──
  // When user reopens the app after midnight, this ensures the day resets
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextState === 'active'
      ) {
        console.log('[RootLayout] App came to foreground — checking day reset.');
        checkAndResetDay();
        useAppStore.getState().refreshRegionalSettings();
        if (useAppStore.getState().hasHydrated) NotificationManager.scheduleDailyReminders();
        if (!weatherUpdatedAt || Date.now() - weatherUpdatedAt >= WEATHER_REFRESH_INTERVAL) {
          refreshHydrationContext();
        }
      }
      appState.current = nextState;
    });

    return () => subscription.remove();
  }, [checkAndResetDay, refreshHydrationContext, weatherUpdatedAt]);

  // ── Fallback: periodic check for apps left open past midnight ──
  useEffect(() => {
    const interval = setInterval(() => {
      checkAndResetDay();
    }, 60 * 1000); // Check every 60 seconds

    return () => clearInterval(interval);
  }, [checkAndResetDay]);

  // ── Routing guard ──
  useEffect(() => {
    if (!hasHydrated) return;

    const inOnboardingGroup = segments[0] === '(onboarding)';
    if (!isOnboarded && !inOnboardingGroup) {
      router.replace('/(onboarding)' as any);
    } else if (isOnboarded && inOnboardingGroup) {
      router.replace('/(tabs)' as any);
    }
  }, [hasHydrated, isOnboarded, router, segments]);

  if (readFailed) return <StorageStatus blocking retryReads={retryReads} />;
  if (!hasHydrated || !languageHydrated) return null;

  return (
    <View style={{ flex: 1 }}>
    <StorageStatus blocking={false} retryReads={retryReads} />
    <QuickAddBridge />
      <WaterCollectionBridge />
    <WidgetSyncBridge />
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: glass ? 'none' : 'fade', // Never fade a glass surface or its ancestor.
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      {([
        ['add-water', 'Ekle'], ['water-goal', 'Günlük su hedefi'], ['exercise', 'Egzersiz'], ['reminders', 'Hatırlatma saatleri'],
        ['weekend-reminders', 'Hafta sonu düzeni'],
      ] as const).map(([name, title]) => <Stack.Screen key={name} name={name} options={{
        presentation: 'formSheet', headerShown: name !== 'add-water', title: t(title), sheetGrabberVisible: true,
        sheetAllowedDetents: name === 'add-water' ? [0.6, 1] : [0.75, 1],
        sheetCornerRadius: 28,
        // Entry forms need an explicit light surface: transparent native sheets
        // can inherit a dark system material despite our light text palette.
        contentStyle: { backgroundColor: name === 'add-water' || name === 'exercise' ? colors.surface : colors.background },
        headerStyle: { backgroundColor: name === 'exercise' ? colors.surface : colors.background },
        headerTintColor: colors.textPrimary,
        headerTransparent: false, headerShadowVisible: false,
        headerRight: () => <Pressable accessibilityRole="button" onPress={() => router.back()}><Text style={{ color: colors.primary }}>{t('Kapat')}</Text></Pressable>,
      }} />)}
      <Stack.Screen name="engine-info" options={{ headerShown: true, title: t('Hydra hakkında'), headerShadowVisible: false }} />
      <Stack.Screen name="privacy" options={{ headerShown: true, title: t('Gizlilik politikası'), headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }} />
      <Stack.Screen name="language" options={{ headerShown: true, headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.textPrimary, headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }} />
      <Stack.Screen name="units" options={{ headerShown: true, title: t('Birimler ve saat'), headerBackButtonDisplayMode: 'minimal' }} />
      <Stack.Screen name="+not-found" />
    </Stack>
    <WaterSavedFeedback />
    </View>
  );
}
