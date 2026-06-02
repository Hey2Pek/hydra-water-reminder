import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';

const { height } = Dimensions.get('window');

const wakeOptions = [
  '05:00', '05:30', '06:00', '06:30', '07:00', '07:30',
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00',
];
const sleepOptions = [
  '20:00', '20:30', '21:00', '21:30', '22:00', '22:30',
  '23:00', '23:30', '00:00', '00:30', '01:00', '01:30', '02:00',
];

export default function SleepScreen() {
  const router = useRouter();
  const updateProfile = useAppStore((s) => s.updateProfile);
  const profile = useAppStore((s) => s.userProfile);

  const [wake, setWake] = useState(profile.wakeUpTime);
  const [sleep, setSleep] = useState(profile.bedTime);

  const handleContinue = () => {
    updateProfile({ wakeUpTime: wake, bedTime: sleep });
    router.push('/(onboarding)/location');
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.step}>03 / 05</Text>
        <Text style={styles.title}>Uyku düzeniniz</Text>
        <Text style={styles.subtitle}>
          Su tüketiminizi uyanık olduğunuz saatlere dağıtacağız — siz uyurken rahatsız etmeyeceğiz.
        </Text>
      </View>

      {/* Wake Up */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>GENELLİKLE ŞU SAATTE UYANIRIM</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.timeRow}
        >
          {wakeOptions.map((time) => (
            <TouchableOpacity
              key={time}
              style={[
                styles.timeChip,
                wake === time && styles.timeChipActive,
              ]}
              onPress={() => setWake(time)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.timeText,
                  wake === time && styles.timeTextActive,
                ]}
              >
                {time}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Bedtime */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>GENELLİKLE ŞU SAATTE UYURUM</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.timeRow}
        >
          {sleepOptions.map((time) => (
            <TouchableOpacity
              key={time}
              style={[
                styles.timeChip,
                sleep === time && styles.timeChipActive,
              ]}
              onPress={() => setSleep(time)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.timeText,
                  sleep === time && styles.timeTextActive,
                ]}
              >
                {time}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Preview */}
      <View style={styles.previewCard}>
        <Text style={styles.previewLabel}>AKTİF SAAT ARALIĞINIZ</Text>
        <Text style={styles.previewValue}>
          {wake} → {sleep}
        </Text>
        <Text style={styles.previewNote}>
          Su hatırlatıcıları yalnızca bu saat aralığında gönderilecektir.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={handleContinue}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Devam Et</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: height * 0.08,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.xl,
  },
  step: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.primary,
    letterSpacing: 2,
    fontWeight: typography.weights.medium as any,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h1,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.md,
  },
  timeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  timeChip: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    minWidth: 72,
  },
  timeChipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  timeText: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  timeTextActive: {
    color: colors.primary,
  },
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  previewLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.sm,
  },
  previewValue: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h2,
    color: colors.primary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.sm,
  },
  previewNote: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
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
});
