import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { spacing } from '../../design-system/theme/spacing';
import { typography } from '../../design-system/theme/typography';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store/useAppStore';
import { NotificationManager } from '../../core/notifications/notificationManager';

const features = [
  { icon: '🔔', title: 'Su molaları', desc: 'Gün içinde nazik hatırlatmalar.' },
  { icon: '🌙', title: 'Uyku saatlerinde sessiz', desc: 'Yalnızca seçtiğiniz saatlerde hatırlatır.' },
  { icon: '⚙️', title: 'Kontrol sizde', desc: 'Hatırlatmaları ayarlardan değiştirebilirsiniz.' },
];

export default function PermissionsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const setOnboarded = useAppStore(state => state.setOnboarded);
  const setNotificationsEnabled = useAppStore(state => state.setNotificationsEnabled);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const requesting = useRef(false);
  const finished = useRef(false);

  const finish = useCallback((enabled: boolean) => {
    if (finished.current) return;
    finished.current = true;
    setNotificationsEnabled(enabled);
    setOnboarded(true);
    // The root layout schedules reminders from the updated store.
    router.replace('/(tabs)');
  }, [router, setNotificationsEnabled, setOnboarded]);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      if (requesting.current || finished.current) return;
      const granted = await NotificationManager.checkPermissions();
      if (!mounted || requesting.current || finished.current) return;
      if (granted) finish(true);
      else setChecking(false);
    };
    void check();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void check();
    });
    return () => { mounted = false; subscription.remove(); };
  }, [finish]);

  if (checking) return <View style={styles.loading} />;

  const enable = async () => {
    if (requesting.current || finished.current) return;
    requesting.current = true;
    setBusy(true);
    try { finish(await NotificationManager.requestPermissions()); }
    finally { requesting.current = false; setBusy(false); }
  };

  return (
    <ScrollView style={styles.loading} contentInsetAdjustmentBehavior="never"
      contentContainerStyle={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t('Hedefinizde kalın')}</Text>
        <Text style={styles.subtitle}>{t('Su molalarını hatırlatalım mı?')}</Text>
        <View style={styles.featuresList}>
          {features.map(feature => (
            <View key={feature.title} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{feature.icon}</Text>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{t(feature.title)}</Text>
                <Text style={styles.featureDesc}>{t(feature.desc)}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.footer}>
        <TouchableOpacity testID="enable-notifications" accessibilityRole="button"
          accessibilityState={{ disabled: busy }} disabled={busy} activeOpacity={0.8}
          style={[styles.button, busy && styles.disabled]} onPress={enable}>
          <Text style={styles.buttonText}>{t('Bildirimleri Etkinleştir')}</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="skip-notifications" accessibilityRole="button" disabled={busy}
          accessibilityState={{ disabled: busy }} onPress={() => finish(false)} activeOpacity={0.7}>
          <Text style={styles.skipText}>{t('Belki daha sonra')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// Restore the original cards and full-width action; keep smaller screens scrollable.
const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: colors.background },
  container: {
    flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl,
    paddingBottom: spacing.xxl, justifyContent: 'space-between', gap: spacing.xl,
  },
  content: { flexGrow: 1 },
  title: {
    fontFamily: typography.family.heading, fontSize: typography.sizes.h1,
    color: colors.textPrimary, fontWeight: '700', letterSpacing: -0.5, marginBottom: spacing.md,
  },
  subtitle: {
    fontFamily: typography.family.primary, fontSize: typography.sizes.body,
    color: colors.textSecondary, lineHeight: 24, marginBottom: spacing.xxl,
  },
  featuresList: { gap: spacing.lg },
  featureRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1,
    borderColor: colors.border, padding: spacing.lg,
  },
  featureIcon: { fontSize: 24, marginTop: 2 },
  featureText: { flex: 1 },
  featureTitle: {
    fontFamily: typography.family.primary, fontSize: typography.sizes.body,
    color: colors.textPrimary, fontWeight: '500', marginBottom: 4,
  },
  featureDesc: {
    fontFamily: typography.family.primary, fontSize: typography.sizes.caption,
    color: colors.textTertiary, lineHeight: 20,
  },
  footer: { gap: spacing.md, alignItems: 'center' },
  button: {
    backgroundColor: colors.primary, paddingVertical: 18, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 56,
    boxShadow: '0 6px 12px rgba(27, 96, 209, 0.18)',
  },
  disabled: { opacity: 0.5 },
  buttonText: {
    fontFamily: typography.family.primary, color: colors.textInverse,
    fontSize: typography.sizes.body, fontWeight: '700', textAlign: 'center',
  },
  skipText: {
    fontFamily: typography.family.primary, fontSize: typography.sizes.caption,
    color: colors.textTertiary, paddingVertical: spacing.md,
  },
});
