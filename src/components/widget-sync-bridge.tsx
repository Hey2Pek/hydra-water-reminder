import { useEffect, useRef } from 'react';
import { Alert, AppState } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { t, useLanguageStore } from '../i18n';
import { subscribeWaterWidgetChanges, supportsNativeWaterActions, syncWaterWidgets } from '../core/widgets/widget-sync';

export function WidgetSyncBridge() {
  const errorShown = useRef(false);
  useEffect(() => {
    if (!supportsNativeWaterActions()) return;
    let timer: ReturnType<typeof setTimeout>;
    let disposed = false;
    let lastSignature = '';
    const request = () => {
      clearTimeout(timer);
      if (!useAppStore.getState().hasHydrated || !useLanguageStore.getState().hydrated) return;
      timer = setTimeout(() => {
        if (!disposed) syncWaterWidgets().then(() => { errorShown.current = false; }).catch(error => {
          console.warn('[Hydra widgets] Sync failed; entries retained:', error);
          if (!disposed && !errorShown.current && AppState.currentState === 'active') {
            errorShown.current = true;
            Alert.alert(t('Widget kayıtları alınamadı'), t('Hiçbir kayıt silinmedi. Eşitlemeyi tekrar deneyebilirsiniz.'), [
              { text: t('Daha sonra'), style: 'cancel' },
              { text: t('Tekrar dene'), onPress: () => { errorShown.current = false; request(); } },
            ]);
          }
        });
      }, 100);
    };
    const store = useAppStore.subscribe(state => {
      const signature = JSON.stringify([state.hasHydrated, state.isOnboarded, state.waterDataEpoch, state.consumed,
        state.dailyGoal, state.waterGoalMl, state.lastResetDate, state.customCups, state.notificationsEnabled,
        state.focusModeEnabled, state.weekendReminderSchedule, state.userProfile.wakeUpTime, state.userProfile.bedTime,
        state.waterCollection.selected, state.unitPreferences, state.regionalSettings]);
      if (signature !== lastSignature) { lastSignature = signature; request(); }
    });
    const language = useLanguageStore.subscribe(request);
    const lifecycle = AppState.addEventListener('change', state => { if (state === 'active') request(); });
    const native = subscribeWaterWidgetChanges(request);
    request();
    return () => { disposed = true; clearTimeout(timer); store(); language(); lifecycle.remove(); native?.remove(); };
  }, []);
  return null;
}
