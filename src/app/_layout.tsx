import { Stack } from 'expo-router';
import { useAppStore } from '../store/useAppStore';
import { colors } from '../design-system/theme/colors';
import { useEffect, useRef } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { AppState, type AppStateStatus } from 'react-native';
import { NotificationManager } from '../core/notifications/notificationManager';

export default function RootLayout() {
  const isOnboarded = useAppStore((state) => state.isOnboarded);
  const checkAndResetDay = useAppStore((state) => state.checkAndResetDay);
  const segments = useSegments();
  const router = useRouter();
  const appState = useRef(AppState.currentState);

  // ── Initialize notifications & check for day change on mount ──
  useEffect(() => {
    NotificationManager.init();
    // Check if we need to reset daily data (e.g. app wasn't opened since yesterday)
    checkAndResetDay();
    // Ensure daily reminders are scheduled (safe to call multiple times —
    // it cancels existing ones first, so no duplicates)
    if (isOnboarded) {
      NotificationManager.scheduleDailyReminders();
    }
  }, []);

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
      }
      appState.current = nextState;
    });

    return () => subscription.remove();
  }, [checkAndResetDay]);

  // ── Fallback: periodic check for apps left open past midnight ──
  useEffect(() => {
    const interval = setInterval(() => {
      checkAndResetDay();
    }, 60 * 1000); // Check every 60 seconds

    return () => clearInterval(interval);
  }, [checkAndResetDay]);

  // ── Routing guard ──
  useEffect(() => {
    const inOnboardingGroup = segments[0] === '(onboarding)';
    const inTabsGroup = segments[0] === '(tabs)';

    if (!isOnboarded && !inOnboardingGroup) {
      router.replace('/(onboarding)' as any);
    } else if (isOnboarded && inOnboardingGroup) {
      router.replace('/(tabs)' as any);
    }
  }, [isOnboarded, segments]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      <Stack.Screen name="engine-info" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}
