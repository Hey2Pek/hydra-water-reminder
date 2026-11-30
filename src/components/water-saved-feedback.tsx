import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';
import { useUnits } from './use-units';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';

/** Shown only after durable water storage, on every originating tab. */
export function WaterSavedFeedback() {
  const notice = useAppStore(s => s.waterSaveFeedback);
  const clear = useAppStore(s => s.setWaterSaveFeedback);
  const units = useUnits();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (notice == null) return;
    const timer = setTimeout(() => clear(null), 4500);
    return () => clearTimeout(timer);
  }, [notice, clear]);
  if (notice == null) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + 8, left: 20, right: 20, padding: 16,
    borderRadius: 16, backgroundColor: colors.primary, zIndex: 1000, boxShadow: '0 6px 20px rgba(27,96,209,0.18)' }}>
    <Text testID="water-saved-feedback" accessibilityRole="alert" style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: '600' }}>✓ {t('{0} su kaydedildi.', { 0: units.waterText(notice.amount) })}</Text>
  </View>;
}
