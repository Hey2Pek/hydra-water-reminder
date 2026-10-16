import React from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';
import { typography } from '../design-system/theme/typography';

export function WeatherAttribution() {
  const { t } = useTranslation();
  const open = (url: string) => { Linking.openURL(url).catch(() => Alert.alert(t('Bağlantı açılamadı.'))); };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm }}>
      <Pressable accessibilityRole="link" accessibilityLabel={t('Hava verisi: Open-Meteo')}
        onPress={() => open('https://open-meteo.com/')} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: colors.primary, fontSize: typography.sizes.caption }}>{t('Hava verisi: Open-Meteo')} ↗</Text>
      </Pressable>
      <Pressable accessibilityRole="link" accessibilityLabel={t('Hava verisi lisansı: CC BY 4.0')}
        onPress={() => open('https://creativecommons.org/licenses/by/4.0/')} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.caption }}>CC BY 4.0 ↗</Text>
      </Pressable>
    </View>
  );
}
