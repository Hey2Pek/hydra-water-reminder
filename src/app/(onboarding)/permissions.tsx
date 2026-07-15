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
    desc: 'Doğru anlarda nazik ve tekrarlamayan bildirimler',
  },
  {
    icon: '🌡️',
    title: 'Hava Durumu Duyarlılığı',
    desc: 'Hedefleri yerel ikliminize göre otomatik günceller',
  },
  {
    icon: '🧠',
    title: 'Uyum Sağlayan Algoritma',
    desc: 'Siz kullandıkça alışkanlıklarınıza göre daha da akıllı hale gelir',
  },
];

export default function PermissionsScreen() {
  const router = useRouter();
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkExisting = async () => {
      const alreadyGranted = await NotificationManager.checkPermissions();
      if (alreadyGranted) {
        setOnboarded(true);
        setTimeout(() => {
          NotificationManager.scheduleDailyReminders();
        }, 500);
        router.replace('/(tabs)' as any);
      } else {
        setIsChecking(false);
      }
    };
    checkExisting();
  }, []);

  const handleEnable = async () => {
    const granted = await NotificationManager.requestPermissions();
    setOnboarded(true);
    // Start scheduling notifications now that onboarding is complete
    if (granted) {
      // Small delay to ensure store has updated isOnboarded before scheduling
      setTimeout(() => {
        NotificationManager.scheduleDailyReminders();
      }, 500);
    }
    router.replace('/(tabs)' as any);
  };

  const handleSkip = () => {
    setOnboarded(true);
    // Even if user skips permission, attempt to schedule (will be no-op if permission denied)
    setTimeout(() => {
      NotificationManager.scheduleDailyReminders();
    }, 500);
    router.replace('/(tabs)' as any);
  };

  if (isChecking) {
    return <View style={styles.container} />; // Or a simple loader if preferred
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Hedefinizde kalın</Text>
        <Text style={styles.subtitle}>
          Yapay zeka destekli akıllı hatırlatıcıları almak için bildirimleri etkinleştirin.
          Asla spam atmayız — sadece gerçekten önemli anlarda ulaşırız.
        </Text>

        <View style={styles.featuresList}>
          {features.map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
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
          <Text style={styles.buttonText}>Bildirimleri Etkinleştir</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>Belki daha sonra</Text>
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
