import { useTranslation } from "../i18n";
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';
import { typography } from '../design-system/theme/typography';

export default function NotFoundScreen() {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>404</Text>
      <Text style={styles.title}>{t("Bu sayfa bulunamadı.")}</Text>
      <Text style={styles.description}>
        {t("Bağlantı geçersiz veya sayfa artık mevcut değil.")}</Text>
      <Link href="/" style={styles.link}>
        {t("Ana sayfaya dön")}</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  eyebrow: {
    color: colors.primary,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    fontWeight: typography.weights.bold as any,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  title: {
    color: colors.textPrimary,
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h2,
    fontWeight: typography.weights.bold as any,
    textAlign: 'center',
  },
  description: {
    color: colors.textSecondary,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    lineHeight: 24,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  link: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    color: colors.textInverse,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.semiBold as any,
    marginTop: spacing.xl,
    overflow: 'hidden',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
});
