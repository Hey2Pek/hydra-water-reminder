import { useEffect } from 'react';
import { usePathname, useRootNavigationState, useRouter } from 'expo-router';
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
  useEffect(() => {
    if (!requested || !hydrated || !onboarded || !navigation?.key) return;
    clear(false);
    if (pathname !== '/add-water') router.push('/add-water');
  }, [requested, hydrated, onboarded, navigation?.key, pathname, clear, router]);
  return null;
}
