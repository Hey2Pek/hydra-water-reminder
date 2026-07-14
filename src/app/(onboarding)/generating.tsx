import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import { HydrationEngine } from '../../core/ai/hydrationEngine';

const { height, width } = Dimensions.get('window');

const steps = [
  'Vücut yapınız analiz ediliyor...',
  'Yaşam tarzınız hesaba katılıyor...',
  'Uyku düzeniniz haritalandırılıyor...',
  'Yerel iklim verileri kontrol ediliyor...',
  'Kişisel planınız oluşturuluyor...',
];

export default function GeneratingScreen() {
  const router = useRouter();
  const profile = useAppStore((s) => s.userProfile);
  const setDailyGoal = useAppStore((s) => s.setDailyGoal);
  const setBaseGoal = useAppStore((s) => s.setBaseGoal);

  const [currentStep, setCurrentStep] = useState(0);
  const [generatedGoal, setGeneratedGoal] = useState<number | null>(null);

  useEffect(() => {
    // Animate through steps
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < steps.length - 1) return prev + 1;
        clearInterval(interval);
        return prev;
      });
    }, 700);

    // Calculate goal after "animation"
    const timeout = setTimeout(() => {
      const base = HydrationEngine.calculateBaseGoal(profile);
      const dynamic = HydrationEngine.calculateDynamicGoal(base, profile);
      setGeneratedGoal(dynamic);
      setBaseGoal(dynamic);
      setDailyGoal(dynamic);
    }, steps.length * 700 + 300);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  const handleContinue = () => {
    router.push('/(onboarding)/permissions');
  };

  return (
    <View style={styles.container}>
      {/* Steps List */}
      <View style={styles.content}>
        <Text style={styles.step}>05 / 05</Text>
        <Text style={styles.title}>
          {generatedGoal ? 'Planınız hazır.' : 'Planınız oluşturuluyor'}
        </Text>

        <View style={styles.stepsList}>
          {steps.map((text, i) => (
            <View key={i} style={styles.stepRow}>
              <View
                style={[
                  styles.dot,
                  i <= currentStep && styles.dotActive,
                  i < currentStep && styles.dotCompleted,
                ]}
              />
              <Text
                style={[
                  styles.stepText,
                  i <= currentStep && styles.stepTextActive,
                ]}
              >
                {text}
              </Text>
            </View>
          ))}
        </View>

        {/* Result */}
        {generatedGoal && (
          <View style={styles.resultCard}>
            <Text style={styles.resultLabel}>GÜNLÜK HEDEFİNİZ</Text>
            <View style={styles.resultRow}>
              <Text style={styles.resultNumber}>{generatedGoal}</Text>
              <Text style={styles.resultUnit}>ml</Text>
            </View>
            <Text style={styles.resultNote}>
              Hesaplanan veriler: {[
                profile.weight ? `${profile.weight}kg` : null,
                profile.gender === 'male' ? 'Erkek' : profile.gender === 'female' ? 'Kadın' : profile.gender === 'other' ? 'Diğer' : null,
                `${profile.activityLevel === 'sedentary' ? 'Hareketsiz' : profile.activityLevel === 'light' ? 'Az Aktif' : profile.activityLevel === 'moderate' ? 'Orta Aktif' : profile.activityLevel === 'active' ? 'Çok Aktif' : 'Süper Aktif'} aktivite`,
                profile.city || null,
              ].filter(Boolean).join(' · ')}
            </Text>
            <Text style={styles.dynamicNote}>
              Bu baz hedefinizdir. Gün içinde tükettiğiniz içecekler ve egzersizlerle hedefiniz dinamik olarak güncellenecektir.
            </Text>
          </View>
        )}
      </View>

      {/* Continue button */}
      {generatedGoal && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.button}
            onPress={handleContinue}
          >
            <Text style={styles.buttonText}>Devam Et</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: height * 0.08,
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
