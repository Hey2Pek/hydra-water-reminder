import { useDurableSave } from '../../components/use-durable-save';
import { useTranslation } from '../../i18n';
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';

import { GlassPrimaryButton } from '../../components/ui/glass-primary-button';
import { useAppStore } from '../../store/useAppStore';
import { useUnits } from '../../components/use-units';



export default function GeneratingScreen() {
  const { t } = useTranslation();
  const units = useUnits();
  const router = useRouter();
  const generatedGoal = useAppStore((state) => state.dailyGoal);
  const calculateGoal = useAppStore((state) => state.useCalculatedWaterGoal);
  const durable = useDurableSave(() => router.push('/(onboarding)/permissions'));
  React.useEffect(() => { calculateGoal(); }, [calculateGoal]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={[styles.container, { flex: undefined, flexGrow: 1 }]}
    >
      <View style={styles.content}>
        <Text style={styles.step}>04 / 04</Text>
        <Text style={styles.title}>{t(generatedGoal > 0 ? 'Planınız hazır.' : 'Takibe hazırsınız.')}</Text>
        <Text style={[styles.stepText, styles.stepTextActive, { marginBottom: spacing.lg }]}>
          {t(generatedGoal > 0 ? 'Başlangıç su hedefiniz hazır. Ayarlardan değiştirebilirsiniz.' : 'Bu profil için yetişkin hesabı kullanılmaz. Ayarlardan size uygun hedefi seçebilirsiniz.')}
        </Text>
        <View style={styles.resultCard}>
          <Text style={styles.resultLabel}>{t('GÜNLÜK SU HEDEFİNİZ')}</Text>
          <View style={styles.resultRow}>
            <Text selectable style={styles.resultNumber}>{generatedGoal > 0 ? units.waterNumber(generatedGoal) : '—'}</Text>
            <Text style={styles.resultUnit}>{units.waterUnit}</Text>
          </View>
          <Text style={styles.resultNote}>
            {t('Bu bir başlangıç tahminidir, tıbbi öneri değildir.')}
          </Text>
          <Text style={styles.dynamicNote}>
            {t('Hedefe ulaşmak için kendinizi zorlamayın.')}
          </Text>
        </View>

      </View>
      <View style={styles.footer}>
        <GlassPrimaryButton style={styles.button} textStyle={styles.buttonText}
          label={t('Devam Et')} onPress={() => durable.save(() => {})} disabled={durable.busy} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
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
    marginBottom: spacing.xl,
  },
  stepsList: {
    gap: spacing.lg,
    marginBottom: spacing.xxl,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceHighlight,
  },
  dotActive: {
    backgroundColor: colors.primary,
    opacity: 0.6,
  },
  dotCompleted: {
    backgroundColor: colors.success,
    opacity: 1,
  },
  stepText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textTertiary,
  },
  stepTextActive: {
    color: colors.textSecondary,
  },
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  resultLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.md,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  resultNumber: {
    fontFamily: typography.family.heading,
    fontSize: 56,
    color: colors.primary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -2,
  },
  resultUnit: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.h3,
    color: colors.textTertiary,
    fontWeight: typography.weights.medium as any,
  },
  resultNote: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 20,
  },
  dynamicNote: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.secondary,
    textAlign: 'center',
    lineHeight: 16,
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
  footer: {
    marginTop: spacing.lg,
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
