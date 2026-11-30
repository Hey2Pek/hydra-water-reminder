import React from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from '../i18n';
import { privacyPolicy } from '../core/privacy-policy';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';
import { typography } from '../design-system/theme/typography';

export default function PrivacyScreen() {
  const { t, language } = useTranslation();
  const policy = privacyPolicy[language];
  const links = [[t('Web gizlilik politikası'), policy.url], ['Apple Weather', 'https://www.apple.com/legal/privacy/data/en/weather/'],
    ['Apple Maps', 'https://www.apple.com/legal/privacy/data/en/apple-maps/'],
    ['Apple', 'https://www.apple.com/legal/privacy/'], ['Google', 'https://policies.google.com/privacy'],
    ['emrhngler@gmail.com', 'mailto:emrhngler@gmail.com']];
  return <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
    <Text selectable style={{ color: colors.textSecondary }}>{policy.updated}</Text>
    {policy.sections.map(([title, body]) => <View key={title} style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.textPrimary, fontSize: typography.sizes.h3, fontWeight: '600' }}>{title}</Text>
      <Text selectable style={{ color: colors.textSecondary, fontSize: typography.sizes.body, lineHeight: 24 }}>{body}</Text>
    </View>)}
    {links.map(([label, url]) => <Pressable key={url} accessibilityRole="link" onPress={() => { Linking.openURL(url).catch(() => Alert.alert(t('Bağlantı açılamadı.'))); }} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text style={{ color: colors.primary }}>{label} ↗</Text>
    </Pressable>)}
  </ScrollView>;
}
