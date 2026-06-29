import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, Dimensions, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';

const { height } = Dimensions.get('window');

const popularCities = [
  'İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Londra',
  'New York', 'Berlin', 'Tokyo', 'Dubai', 'Paris',
];

export default function LocationScreen() {
  const router = useRouter();
  const updateProfile = useAppStore((s) => s.updateProfile);
  const profile = useAppStore((s) => s.userProfile);

  const [city, setCity] = useState(profile.city);
  const [customCity, setCustomCity] = useState('');

  const selectedCity = city || customCity;

  const handleContinue = () => {
    updateProfile({ city: selectedCity });
    router.push('/(onboarding)/generating');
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
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
      >
        <View style={styles.header}>
          <Text style={styles.step}>04 / 05</Text>
          <Text style={styles.title}>Yaşadığınız şehir</Text>
          <Text style={styles.subtitle}>
            İklim, hidrasyon ihtiyacınızı doğrudan etkiler. Günlük hedefinizi düzenlemek için yerel hava durumu verilerini kullanacağız.
          </Text>
        </View>

        {/* Search/Custom Input */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ŞEHRİNİZİ YAZIN</Text>
          <TextInput
            style={styles.searchInput}
            value={customCity}
            onChangeText={(text) => {
              setCustomCity(text);
              setCity(''); // deselect popular city when typing
            }}
            placeholder="Örn. İstanbul, Ankara, İzmir..."
            placeholderTextColor={colors.textTertiary}
            autoCorrect={false}
          />
        </View>

        {/* Popular cities */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>VEYA SEÇİN</Text>
          <View style={styles.citiesGrid}>
            {popularCities.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.cityChip,
                  city === c && styles.cityChipActive,
                ]}
                onPress={() => {
                  setCity(c);
                  setCustomCity('');
                }}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.cityText,
                    city === c && styles.cityTextActive,
                  ]}
                >
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Neden buna ihtiyacımız var?</Text>
          <Text style={styles.infoText}>
            İstanbul'da 35°C derecelik sıcak bir gün, vücudunuzun terleme yoluyla önemli ölçüde daha fazla su kaybettiği anlamına gelir.
            Sıcak veya kuru günlerde günlük su hedefinizi otomatik olarak artıracağız.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.button, !selectedCity && styles.buttonDisabled]}
          onPress={handleContinue}
          disabled={!selectedCity}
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
  searchInput: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 18,
    paddingHorizontal: spacing.lg,
  },
  citiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cityChip: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cityChipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  cityText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  cityTextActive: {
    color: colors.primary,
  },
  infoCard: {
    backgroundColor: colors.primaryMuted,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(168, 199, 250, 0.1)',
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  infoTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.primary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.sm,
  },
  infoText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    lineHeight: 20,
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
