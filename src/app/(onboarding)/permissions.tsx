import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import React, { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store/useAppStore';
import { NotificationManager } from '../../core/notifications/notificationManager';
import { NativeAction } from '../../components/ui/native-controls';
import { colors } from '../../design-system/theme/colors';
export default function PermissionsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { setOnboarded, setNotificationsEnabled } = useAppStore();
  const [busy, setBusy] = useState(false);
  const finish = (enabled: boolean) => { setNotificationsEnabled(enabled); setOnboarded(true); router.replace('/(tabs)'); };
  return <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xlPlus, gap: spacing.lg, flexGrow: 1 }}>
    <Text style={{ fontSize: typography.sizes.h1, fontWeight: '700', color: colors.textPrimary }}>{t('Hazırsınız!')}</Text>
    <Text style={{ fontSize: typography.sizes.body, lineHeight: 23, color: colors.textSecondary }}>{t('Su molalarını hatırlatalım mı?')}</Text>
    <View style={{ flex: 1 }} />
    <NativeAction label={t('Bildirimleri aç')} disabled={busy} onPress={async () => {
      setBusy(true);
      try { finish(await NotificationManager.requestPermissions()); } finally { setBusy(false); }
    }} />
    <NativeAction variant="text" label={t('Şimdilik geç')} disabled={busy} onPress={() => finish(false)} />
  </ScrollView>;
}
