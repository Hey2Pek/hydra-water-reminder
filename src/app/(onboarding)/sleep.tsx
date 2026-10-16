import { useDurableSave } from '../../components/use-durable-save';
import { useTranslation } from "../../i18n";
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { GlassPrimaryButton } from '../../components/ui/glass-primary-button';
import { useAppStore, NotificationFrequency } from '../../store/useAppStore';


export default function SleepScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const updateProfile = useAppStore((s) => s.updateProfile);
  const profile = useAppStore((s) => s.userProfile);

  const [wH, wM] = (profile.wakeUpTime || '07:00').split(':');
  const [bH, bM] = (profile.bedTime || '23:00').split(':');

  const [wakeHour, setWakeHour] = useState(wH);
  const [wakeMin, setWakeMin] = useState(wM);
  const [bedHour, setBedHour] = useState(bH);
  const [bedMin, setBedMin] = useState(bM);

  const storeFrequency = useAppStore((s) => s.notificationFrequency);
  const storeCustomInterval = useAppStore((s) => s.customNotificationInterval) || 1.5;
  const setNotificationFrequency = useAppStore((s) => s.setNotificationFrequency);

  const [frequency, setFrequency] = useState<NotificationFrequency>(storeFrequency || 'normal');

  const initialH = String(Math.floor(storeCustomInterval)).padStart(2, '0');
  const initialM = String(Math.round((storeCustomInterval - Math.floor(storeCustomInterval)) * 60)).padStart(2, '0');
  const [customHour, setCustomHour] = useState(initialH);
  const [customMin, setCustomMin] = useState(initialM);

  const frequencyOptions: { label: string; value: NotificationFrequency; desc: string }[] = [
    { label: t("Çok"), value: 'high', desc: t("Yarım saatte bir") },
    { label: t("Normal"), value: 'normal', desc: t("Saatte bir") },
    { label: t("Az"), value: 'low', desc: t("İki saatte bir") },
    { label: t("Özel"), value: 'custom', desc: t("Kendi aralığını seç") },
  ];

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

  const durable = useDurableSave(() => router.push('/(onboarding)/generating'));
  const handleContinue = () => durable.save(() => {
    updateProfile({ wakeUpTime: wakeDisplay, bedTime: bedDisplay });

    let customVal = 1.5;
    if (frequency === 'custom') {
      const h = parseInt(customHour, 10) || 0;
      const m = parseInt(customMin, 10) || 0;
      customVal = h + m / 60;
      if (customVal < 0.25) customVal = 0.25; // Minimum 15 minutes
    }

    setNotificationFrequency(frequency, frequency === 'custom' ? customVal : undefined);
  });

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
          <Text style={styles.step}>03 / 04</Text>
          <Text style={styles.title}>{t("Uyku düzeniniz")}</Text>
          <Text style={styles.subtitle}>
            {t("Su tüketiminizi uyanık olduğunuz saatlere dağıtacağız — siz uyurken rahatsız etmeyeceğiz.")}</Text>
        </View>

        {/* Time Inputs */}
        <View style={styles.timeCard}>
          <View style={styles.timeInputRow}>
            <View style={styles.timeInputCol}>
              <Text style={styles.timeLabel}>{t("☀️ Uyanma Saati")}</Text>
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
              <Text style={styles.timeLabel}>{t("🌙 Yatma Saati")}</Text>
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
          <Text style={styles.previewLabel}>{t("AKTİF SAAT ARALIĞINIZ")}</Text>
          <Text style={styles.previewValue}>
            {wakeDisplay} → {bedDisplay}
          </Text>
          <Text style={styles.previewNote}>
            {t("Su hatırlatıcıları yalnızca bu saat aralığında gönderilecektir.")}</Text>
        </View>

        {/* Notification Frequency */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("BİLDİRİM SIKLIĞI")}</Text>
          <View style={styles.freqGrid}>
            {frequencyOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.freqCard,
                  frequency === opt.value && styles.freqCardActive,
                ]}
                onPress={() => setFrequency(opt.value)}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.freqText,
                  frequency === opt.value && styles.freqTextActive,
                ]}>{t(opt.label)}</Text>
                <Text style={[
                  styles.freqDesc,
                  frequency === opt.value && styles.freqDescActive,
                ]}>{t(opt.desc)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Custom interval input */}
          {frequency === 'custom' && (
            <View style={styles.customFreqRow}>
              <Text style={styles.customFreqLabel}>{t("Hatırlatılma aralığı:")}</Text>
              <View style={styles.timeCombo}>
                <TextInput
                  style={styles.timeInput}
                  value={customHour}
                  onChangeText={(t) => setCustomHour(t.replace(/[^0-9]/g, '').slice(0, 2))}
                  onBlur={() => setCustomHour(clampHour(customHour))}
                  placeholder="01"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                  maxLength={2}
                />
                <Text style={styles.timeColon}>:</Text>
                <TextInput
                  style={styles.timeInput}
                  value={customMin}
                  onChangeText={(t) => setCustomMin(t.replace(/[^0-9]/g, '').slice(0, 2))}
                  onBlur={() => setCustomMin(clampMin(customMin))}
                  placeholder="30"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
            </View>
          )}
        </View>

        <GlassPrimaryButton style={styles.button} textStyle={styles.buttonText} label={t("Devam Et")} onPress={handleContinue} disabled={durable.busy} />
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
    paddingTop: spacing.lg,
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

  // ── Frequency Styles ──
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
  freqGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  freqCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  freqCardActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  freqText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: 4,
  },
  freqTextActive: {
    color: colors.primary,
  },
  freqDesc: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
  },
  freqDescActive: {
    color: colors.primary,
    opacity: 0.8,
  },
  customFreqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 14,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  customFreqLabel: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  customFreqInput: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 60,
    textAlign: 'center',
    marginRight: spacing.sm,
  },
  customFreqUnit: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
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
