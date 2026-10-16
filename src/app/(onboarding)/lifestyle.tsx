import { useDurableSave } from '../../components/use-durable-save';
import { useTranslation } from "../../i18n";
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { GlassPrimaryButton } from '../../components/ui/glass-primary-button';
import { useAppStore, ActivityLevel } from '../../store/useAppStore';


const activityOptions: { label: string; desc: string; value: ActivityLevel }[] = [
  { label: 'Hareketsiz', desc: 'Masa başı iş, minimum hareket', value: 'sedentary' },
  { label: 'Az Aktif', desc: 'Kısa yürüyüşler, çoğunlukla oturarak geçen gün', value: 'light' },
  { label: 'Orta Aktif', desc: 'Sık ayakta kalma ve hareketli günlük rutin', value: 'moderate' },
  { label: 'Çok Aktif', desc: 'Uzun yürüyüşler veya fiziksel iş', value: 'active' },
  { label: 'Süper Aktif', desc: 'Günün büyük bölümünde yoğun fiziksel hareket', value: 'very_active' },
];

export default function LifestyleScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const updateProfile = useAppStore((s) => s.updateProfile);
  const profile = useAppStore((s) => s.userProfile);

  const [activity, setActivity] = useState<ActivityLevel>(profile.activityLevel);




  const durable = useDurableSave(() => router.push('/(onboarding)/sleep'));
  const handleContinue = () => {
    return durable.save(() => updateProfile({
      activityLevel: activity,


    }));
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.step}>02 / 04</Text>
        <Text style={styles.title}>{t("Yaşam tarzınız")}</Text>
        <Text style={styles.subtitle}>
          {t("Antrenman dışındaki günlük hareketinizi seçin.")}</Text>
      </View>

      {/* Activity Level */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{t("AKTİVİTE SEVİYESİ")}</Text>
        {activityOptions.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.optionCard,
              activity === opt.value && styles.optionCardActive,
            ]}
            onPress={() => setActivity(opt.value)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.optionLabel,
                activity === opt.value && styles.optionLabelActive,
              ]}
            >
              {t(opt.label)}
            </Text>
            <Text style={styles.optionDesc}>{t(opt.desc)}</Text>
          </TouchableOpacity>
        ))}
      </View>



      <Text style={styles.sectionNote}>{t('Egzersizlerinizi daha sonra kaydedebilirsiniz.')}</Text>
      {durable.failed && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
      {/* Continue */}
      <GlassPrimaryButton style={styles.button} textStyle={styles.buttonText} label={t("Devam Et")} onPress={handleContinue} disabled={durable.busy} />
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
  section: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.xs,
  },
  sectionNote: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.secondary,
    lineHeight: 16,
    marginBottom: spacing.md,
    fontStyle: 'italic',
  },
  optionCard: {
    paddingVertical: 16,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  optionCardActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  optionLabel: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
    marginBottom: 2,
  },
  optionLabelActive: {
    color: colors.primary,
  },
  optionDesc: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  chipRowWrap: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chip: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  chipTextActive: {
    color: colors.primary,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
  },
  counterButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.surfaceHighlight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterButtonText: {
    fontFamily: typography.family.heading,
    fontSize: 24,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
  },
  counterValue: {
    flex: 1,
    alignItems: 'center',
  },
  counterNumber: {
    fontFamily: typography.family.heading,
    fontSize: 28,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
  },
  counterUnit: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: spacing.md,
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
