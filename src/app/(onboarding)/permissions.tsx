import { useTranslation } from "../../i18n";
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import { NotificationManager } from '../../core/notifications/notificationManager';

const { height } = Dimensions.get('window');

const features = [
  {
    icon: '🔔',
    title: 'Akıllı Hatırlatıcılar',
    desc: 'Uyku düzeninize ve seçtiğiniz sıklığa göre planlanan hatırlatıcılar',
  },
  {
    icon: '🌡️',
    title: 'Hava Durumu Duyarlılığı',
    desc: 'Hedefleri yerel ikliminize göre otomatik günceller',
  },
  {
    icon: '🧠',
    title: 'Dinamik Hedef Motoru',
    desc: 'Profil, hava ve egzersize göre hedef tahmini; içeceklerle tüketim takibi',
  },
];

export default function PermissionsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const setNotificationsEnabled = useAppStore((s) => s.setNotificationsEnabled);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkExisting = async () => {
      const alreadyGranted = await NotificationManager.checkPermissions();
      if (alreadyGranted) {
        setNotificationsEnabled(true);
        setOnboarded(true);
        router.replace('/(tabs)' as any);
      } else {
        setIsChecking(false);
      }
    };
    checkExisting();
  }, [router, setNotificationsEnabled, setOnboarded]);

  const handleEnable = async () => {
    const granted = await NotificationManager.requestPermissions();
    setNotificationsEnabled(granted);
    setOnboarded(true);
    router.replace('/(tabs)' as any);
  };

  const handleSkip = () => {
    setNotificationsEnabled(false);
    setOnboarded(true);
    router.replace('/(tabs)' as any);
  };

  if (isChecking) {
    return <View style={styles.container} />; // Or a simple loader if preferred
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t("Hedefinizde kalın")}</Text>
        <Text style={styles.subtitle}>
          {t("Seçtiğiniz saatlerde su hatırlatıcıları almak için bildirimleri açabilirsiniz. İsteğe bağlıdır; sıklığı ayarlardan değiştirebilir veya tamamen kapatabilirsiniz.")}</Text>

        <View style={styles.featuresList}>
          {features.map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{t(f.title)}</Text>
                <Text style={styles.featureDesc}>{t(f.desc)}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.button}
          onPress={handleEnable}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>{t("Bildirimleri Etkinleştir")}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>{t("Belki daha sonra")}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: height * 0.1,
    paddingBottom: spacing.xxl,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
  },
  title: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h1,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -0.5,
    marginBottom: spacing.md,
  },
  subtitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    lineHeight: 24,
    marginBottom: spacing.xxl,
  },
  featuresList: {
    gap: spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  featureIcon: {
    fontSize: 24,
    marginTop: 2,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
    marginBottom: 4,
  },
  featureDesc: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    lineHeight: 20,
  },
  footer: {
    gap: spacing.md,
    alignItems: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    width: '100%',
    elevation: 3,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  buttonText: {
    fontFamily: typography.family.primary,
    color: colors.textInverse,
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.bold as any,
  },
  skipText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    paddingVertical: spacing.sm,
  },
});
