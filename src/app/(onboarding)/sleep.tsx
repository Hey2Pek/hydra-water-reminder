import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions, TextInput,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';

const { height } = Dimensions.get('window');

export default function SleepScreen() {
  const router = useRouter();
  const updateProfile = useAppStore((s) => s.updateProfile);
  const profile = useAppStore((s) => s.userProfile);

  const [wH, wM] = (profile.wakeUpTime || '07:00').split(':');
  const [bH, bM] = (profile.bedTime || '23:00').split(':');

  const [wakeHour, setWakeHour] = useState(wH);
  const [wakeMin, setWakeMin] = useState(wM);
  const [bedHour, setBedHour] = useState(bH);
  const [bedMin, setBedMin] = useState(bM);

  const clampHour = (val: string): string => {
    const n = parseInt(val, 10);
    if (isNaN(n)) return '00';
    return String(Math.min(23, Math.max(0, n))).padStart(2, '0');
  };
  const clampMin = (val: string): string => {
    const n = parseInt(val, 10);
    if (isNaN(n)) return '00';
    return String(Math.min(59, Math.max(0, n))).padStart(2, '0');
  };

  const wakeDisplay = `${clampHour(wakeHour)}:${clampMin(wakeMin)}`;
  const bedDisplay = `${clampHour(bedHour)}:${clampMin(bedMin)}`;

  const handleContinue = () => {
    updateProfile({ wakeUpTime: wakeDisplay, bedTime: bedDisplay });
    router.push('/(onboarding)/location');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.step}>03 / 05</Text>
          <Text style={styles.title}>Uyku düzeniniz</Text>
          <Text style={styles.subtitle}>
            Su tüketiminizi uyanık olduğunuz saatlere dağıtacağız — siz uyurken rahatsız etmeyeceğiz.
          </Text>
        </View>

        {/* Time Inputs */}
        <View style={styles.timeCard}>
          <View style={styles.timeInputRow}>
            <View style={styles.timeInputCol}>
              <Text style={styles.timeLabel}>☀️ Uyanma Saati</Text>
              <View style={styles.timeCombo}>
                <TextInput
                  style={styles.timeInput}
                  value={wakeHour}
                  onChangeText={(t) => setWakeHour(t.replace(/[^0-9]/g, '').slice(0, 2))}
                  onBlur={() => setWakeHour(clampHour(wakeHour))}
                  placeholder="07"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                  maxLength={2}
                />
                <Text style={styles.timeColon}>:</Text>
                <TextInput
                  style={styles.timeInput}
                  value={wakeMin}
                  onChangeText={(t) => setWakeMin(t.replace(/[^0-9]/g, '').slice(0, 2))}
                  onBlur={() => setWakeMin(clampMin(wakeMin))}
                  placeholder="00"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
            </View>
            <Text style={styles.timeSeparator}>→</Text>
            <View style={styles.timeInputCol}>
              <Text style={styles.timeLabel}>🌙 Yatma Saati</Text>
              <View style={styles.timeCombo}>
                <TextInput
                  style={styles.timeInput}
                  value={bedHour}
                  onChangeText={(t) => setBedHour(t.replace(/[^0-9]/g, '').slice(0, 2))}
                  onBlur={() => setBedHour(clampHour(bedHour))}
                  placeholder="23"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                  maxLength={2}
                />
                <Text style={styles.timeColon}>:</Text>
                <TextInput
                  style={styles.timeInput}
                  value={bedMin}
                  onChangeText={(t) => setBedMin(t.replace(/[^0-9]/g, '').slice(0, 2))}
                  onBlur={() => setBedMin(clampMin(bedMin))}
                  placeholder="00"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
            </View>
          </View>
        </View>

        {/* Preview */}
        <View style={styles.previewCard}>
          <Text style={styles.previewLabel}>AKTİF SAAT ARALIĞINIZ</Text>
          <Text style={styles.previewValue}>
            {wakeDisplay} → {bedDisplay}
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
    </KeyboardAvoidingView>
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

  // ── Time Card ──
  timeCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  timeInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  timeInputCol: {
    flex: 1,
  },
  timeLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 1,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.sm,
  },
  timeCombo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeInput: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h2,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    width: 52,
    textAlign: 'center',
  },
  timeColon: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h2,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    marginHorizontal: 4,
  },
  timeSeparator: {
    fontSize: 22,
    color: colors.textTertiary,
    marginBottom: 18,
  },

  // ── Preview ──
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

  // ── Button ──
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
