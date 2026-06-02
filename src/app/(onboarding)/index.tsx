import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';

const { height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Subtle accent dot */}
      <View style={styles.accentDot} />

      <View style={styles.content}>
        <Text style={styles.label}>HYDRA</Text>
        <Text style={styles.title}>Sizin bedeniniz.{'\n'}Sizin ritminiz.{'\n'}Sizin suyunuz.</Text>
        <Text style={styles.subtitle}>
          Sadece bir hatırlatıcı değil — hayatınıza uyum sağlayan
          yapay zeka destekli akıllı bir hidrasyon motoru.
        </Text>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push('/(onboarding)/physical')}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Başlayın</Text>
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          2 dakikadan az sürer
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: height * 0.12,
    paddingBottom: spacing.xxl,
  },
  accentDot: {
    position: 'absolute',
    top: height * 0.15,
    right: spacing.xxl,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    opacity: 0.6,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  label: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    letterSpacing: 4,
    fontWeight: typography.weights.medium as any,
    marginBottom: spacing.lg,
  },
  title: {
    fontFamily: typography.family.heading,
    fontSize: 40,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -1.2,
    lineHeight: 48,
    marginBottom: spacing.lg,
  },
  subtitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    lineHeight: 24,
    maxWidth: '85%',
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
  footerNote: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
  },
});
