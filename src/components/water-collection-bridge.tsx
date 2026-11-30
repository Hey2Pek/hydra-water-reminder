import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

/** Awards survive missed days and process imported widget history too. */
export function WaterCollectionBridge() {
  useEffect(() => {
    const unsubscribe = useAppStore.subscribe((next, previous) => {
      if (next.hasHydrated !== previous.hasHydrated || next.isOnboarded !== previous.isOnboarded
        || next.history !== previous.history || next.consumed !== previous.consumed
        || next.dailyGoal !== previous.dailyGoal || next.lastResetDate !== previous.lastResetDate) {
        next.reconcileWaterCollection();
      }
    });
    useAppStore.getState().reconcileWaterCollection();
    return unsubscribe;
  }, []);
  return null;
}
