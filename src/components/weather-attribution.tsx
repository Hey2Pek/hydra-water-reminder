import React, { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';
import { typography } from '../design-system/theme/typography';
import { Image } from 'expo-image';
import { useAppStore } from '../store/useAppStore';
import { isWeatherAttribution } from '../core/weather/attribution';

export function WeatherAttribution() {
  const { t } = useTranslation();
  const attribution = useAppStore(state => state.weatherAttribution);
  const provider = useAppStore(state => state.weatherProvider);
  const [failedMarkURL, setFailedMarkURL] = useState<string | null>(null);
  if (provider !== 'apple-weather' || !isWeatherAttribution(attribution)) return null;
  const open = (url: string) => { Linking.openURL(url).catch(() => Alert.alert(t('Bağlantı açılamadı.'))); };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm }}>
      <Pressable accessibilityRole="link" accessibilityLabel={t('Hava verisi: Apple Weather')}
        onPress={() => open(attribution.legalPageURL)} style={{ minHeight: 44, justifyContent: 'center' }}>
        {failedMarkURL === attribution.markURL
          ? <Text style={{ color: colors.textPrimary, fontSize: typography.sizes.caption }}>Apple Weather</Text>
          : <Image source={{ uri: attribution.markURL }} contentFit="contain" accessibilityIgnoresInvertColors
            onError={() => setFailedMarkURL(attribution.markURL)} style={{ width: 104, height: 22 }} />}
      </Pressable>
      <Pressable accessibilityRole="link" accessibilityLabel={t('Hava verisi kaynakları')}
        onPress={() => open(attribution.legalPageURL)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.caption }}>{t('Hava verisi kaynakları')} ↗</Text>
      </Pressable>
    </View>
  );
}
