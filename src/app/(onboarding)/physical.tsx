import { useDurableSave } from '../../components/use-durable-save';
import { useTranslation } from "../../i18n";
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, KeyboardAvoidingView, Platform, Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { GlassPrimaryButton } from '../../components/ui/glass-primary-button';
import { useAppStore, Gender } from '../../store/useAppStore';
import { validatePhysicalProfile } from '../../core/profile-validation';
import { bodyDraft, metricBodyInput } from '../../core/units';
import { useUnits } from '../../components/use-units';


const genderOptions: { label: string; value: Gender }[] = [
  { label: 'Erkek', value: 'male' },
  { label: 'Kadın', value: 'female' },
  { label: 'Diğer', value: 'other' },
];

export default function PhysicalScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const updateProfile = useAppStore((s) => s.updateProfile);
  const profile = useAppStore((s) => s.userProfile);
  const units = useUnits();
  const initial = bodyDraft(profile.weight, profile.height, units.body === 'imperial');

  const [age, setAge] = useState(profile.age?.toString() ?? '');
  const [weight, setWeight] = useState(initial.weight);
  const [heightVal, setHeightVal] = useState(initial.height);
  const [heightInches, setHeightInches] = useState(initial.inches);
  const [canonicalDraft, setCanonicalDraft] = useState({ weight: profile.weight, height: profile.height });
  const previousBody = useRef(units.body);
  useEffect(() => {
    if (previousBody.current === units.body) return;
    const metric = metricBodyInput(weight, heightVal, heightInches, previousBody.current === 'imperial', canonicalDraft);
    const converted = bodyDraft(metric.weight ? Number(metric.weight) : null, metric.height ? Number(metric.height) : null, units.body === 'imperial');
    if (metric.weight !== 'invalid') setWeight(converted.weight);
    if (metric.height !== 'invalid') { setHeightVal(converted.height); setHeightInches(converted.inches); }
    setCanonicalDraft(previous => ({ weight: metric.weight === 'invalid' ? previous.weight : metric.weight ? Number(metric.weight) : null,
      height: metric.height === 'invalid' ? previous.height : metric.height ? Number(metric.height) : null }));
    previousBody.current = units.body;
  }, [units.body, weight, heightVal, heightInches, canonicalDraft]);
  const [gender, setGender] = useState<Gender | null>(profile.gender);

  const metric = metricBodyInput(weight, heightVal, heightInches, units.body === 'imperial', canonicalDraft);
  const validation = validatePhysicalProfile({ age, ...metric, gender });
  const canContinue = validation.valid;

  const durable = useDurableSave(() => router.push('/(onboarding)/lifestyle'));
  const handleContinue = () => {
    if (!validation.valid) return;
    return durable.save(() => updateProfile(validation.values));
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.step}>01 / 04</Text>
          <Text style={styles.title}>{t("Sizin hakkınızda")}</Text>
          <Text style={styles.subtitle}>
            {t("Bilgilerinize göre bir başlangıç su hedefi hesaplayalım.")}</Text>
        </View>

        <Pressable accessibilityRole="button" testID="onboarding-units" onPress={() => router.push('/(onboarding)/units')}
          style={{ paddingVertical: spacing.sm, marginBottom: spacing.md }}><Text style={{ color: colors.primary }}>{t('Birimler ve saat')} · {units.body === 'imperial' ? 'lb · ft/in' : 'kg · cm'} · {units.waterUnit}</Text></Pressable>

        {/* Gender Selector */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("CİNSİYET")}</Text>
          <View style={styles.genderRow}>
            {genderOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.genderCard,
                  gender === opt.value && styles.genderCardActive,
                ]}
                onPress={() => setGender(opt.value)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.genderText,
                    gender === opt.value && styles.genderTextActive,
                  ]}
                >
                  {t(opt.label)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Age */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("YAŞ")}</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={setAge}
              placeholder="25"
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={3}
            />
            <Text style={styles.inputUnit}>{t("yaş")}</Text>
          </View>
          {age.length > 0 && validation.errors.age && <Text accessibilityRole="alert" style={styles.fieldError}>{t(validation.errors.age)}</Text>}
        </View>

        {/* Weight */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("KİLO (İSTEĞE BAĞLI)")}</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={weight}
              onChangeText={setWeight}
              placeholder={units.body === 'imperial' ? '154' : '70'}
              placeholderTextColor={colors.textTertiary}
              keyboardType="decimal-pad"
              maxLength={7}
            />
            <Text style={styles.inputUnit}>{units.body === 'imperial' ? 'lb' : 'kg'}</Text>
          </View>
          {weight.length > 0 && validation.errors.weight && <Text accessibilityRole="alert" style={styles.fieldError}>{t(units.body === 'imperial' ? 'Geçerli bir kilo girin (lb).' : validation.errors.weight)}</Text>}
        </View>

        {/* Height */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("BOY (İSTEĞE BAĞLI)")}</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={heightVal}
              onChangeText={setHeightVal}
              placeholder={units.body === 'imperial' ? '5' : '175'}
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={3}
            />
            <Text style={styles.inputUnit}>{units.body === 'imperial' ? 'ft' : 'cm'}</Text>
          </View>
          {units.body === 'imperial' && <View style={[styles.inputContainer, { marginTop: spacing.sm }]}>
            <TextInput accessibilityLabel={t('Boy (in)')} style={styles.input} value={heightInches} onChangeText={setHeightInches} keyboardType="number-pad" maxLength={2} placeholder="0" placeholderTextColor={colors.textTertiary} />
            <Text style={styles.inputUnit}>in</Text>
          </View>}
          {(heightVal.length > 0 || heightInches.length > 0) && validation.errors.height && <Text accessibilityRole="alert" style={styles.fieldError}>{t(units.body === 'imperial' ? 'Boyu ft ve 0–11 in olarak girin.' : validation.errors.height)}</Text>}
        </View>

        {durable.failed && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
      {/* Continue */}
        <View style={styles.footer}>
          <GlassPrimaryButton style={[styles.button, !canContinue && styles.buttonDisabled]} textStyle={styles.buttonText} label={t("Devam Et")} onPress={handleContinue} disabled={durable.busy || !canContinue} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fieldError: {
    color: colors.error,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    marginTop: spacing.sm,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: 120,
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
  genderRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  genderCard: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  genderCardActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  genderText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  genderTextActive: {
    color: colors.primary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
  },
  input: {
    flex: 1,
    fontFamily: typography.family.heading,
    fontSize: 32,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    paddingVertical: 20,
    letterSpacing: -0.5,
  },
  inputUnit: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textTertiary,
    fontWeight: typography.weights.medium as any,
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
  buttonDisabled: {
    opacity: 0.3,
    shadowOpacity: 0,
  },
  buttonText: {
    fontFamily: typography.family.primary,
    color: colors.textInverse,
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.bold as any,
  },
});
