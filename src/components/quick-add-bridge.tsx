import { useEffect, useRef } from 'react';
import { usePathname, useRootNavigationState, useRouter, useGlobalSearchParams } from 'expo-router';
import { useAppStore } from '../store/useAppStore';

// Legacy callers must not depend on DashboardScreen being mounted or focused.
export function QuickAddBridge() {
  const requested = useAppStore(s => s.showQuickAddModal);
  const clear = useAppStore(s => s.setShowQuickAddModal);
  const hydrated = useAppStore(s => s.hasHydrated);
  const onboarded = useAppStore(s => s.isOnboarded);
  const pathname = usePathname();
  const navigation = useRootNavigationState();
  const router = useRouter();
  const params = useGlobalSearchParams<{ openWaterEntry?: string }>();
  const widgetLaunch = useRef(false);
  useEffect(() => {
    if (params.openWaterEntry !== '1' || !hydrated || !onboarded || !navigation?.key) return;
    // Replace the incoming widget URL with a real home screen before opening
    // the existing sheet. Never leave the sheet as the only cold-start route.
    widgetLaunch.current = true;
    router.replace('/(tabs)');
    clear(true);
  }, [params.openWaterEntry, hydrated, onboarded, navigation?.key, router, clear]);
  useEffect(() => {
    if (!requested || !hydrated || !onboarded || !navigation?.key) return;
    if (widgetLaunch.current && pathname !== '/') return;
    widgetLaunch.current = false;
    clear(false);
    if (pathname !== '/add-water') router.push('/add-water');
  }, [requested, hydrated, onboarded, navigation?.key, pathname, clear, router]);
  return null;
}
