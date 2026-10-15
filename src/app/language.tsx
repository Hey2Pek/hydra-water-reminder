import { Stack } from 'expo-router';
import { Check, GlobeHemisphereWest, DeviceMobile } from 'phosphor-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/design-system/theme/colors';
import { typography } from '@/design-system/theme/typography';
import { useLanguageStore, useTranslation, type LanguagePreference } from '@/i18n';
import { resolveLanguage } from '@/i18n/language';

export default function LanguageScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const preference = useLanguageStore((state) => state.preference);
  const deviceLanguage = useLanguageStore((state) => state.deviceLanguage);
  const setPreference = useLanguageStore((state) => state.setPreference);
  const systemLanguage = resolveLanguage('system', deviceLanguage) === 'tr' ? 'Türkçe' : 'English';
  const options: { value: LanguagePreference; title: string; subtitle: string; initials?: string }[] = [
    { value: 'system', title: t('Cihaz dilini kullan'), subtitle: `${t('Otomatik')} · ${systemLanguage}` },
    { value: 'tr', title: 'Türkçe', subtitle: t('Türkçe'), initials: 'TR' },
    { value: 'en', title: 'English', subtitle: t('İngilizce'), initials: 'EN' },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 24, paddingBottom: Math.max(insets.bottom, 24) + 24, gap: 28 }}
    >
      <Stack.Screen options={{ title: t('Uygulama Dili') }} />
      <View style={{ alignItems: 'center', gap: 14, paddingTop: 20, paddingBottom: 8 }}>
        <View style={{ width: 76, height: 76, borderRadius: 26, backgroundColor: colors.primaryMuted, alignItems: 'center', justifyContent: 'center' }}>
          <GlobeHemisphereWest size={40} color={colors.primary} weight="duotone" />
        </View>
        <Text style={{ fontFamily: typography.family.heading, fontSize: 26, fontWeight: '700', letterSpacing: -0.5, color: colors.textPrimary, textAlign: 'center' }}>{t('Hydra, senin dilinde.')}</Text>
        <Text style={{ fontFamily: typography.family.primary, fontSize: 15, lineHeight: 23, color: colors.textSecondary, textAlign: 'center', maxWidth: 300 }}>{t('Kendini en rahat hissettiğin dili seç.')}</Text>
      </View>

      <View style={{ gap: 12 }} accessibilityRole="radiogroup" accessibilityLabel={t('Uygulama Dili')}>
        <Text style={{ fontFamily: typography.family.primary, fontSize: 11, fontWeight: '600', letterSpacing: 2, color: colors.textSecondary, marginBottom: 2 }}>{t('DİL SEÇİN')}</Text>
        {options.map((option) => {
          const selected = preference === option.value;
          return (
            <Pressable
              key={option.value}
              testID={`language-option-${option.value}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${option.title}, ${option.subtitle}`}
              onPress={() => setPreference(option.value)}
              style={({ pressed }) => ({
                flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 96, padding: 18,
                borderRadius: 20, borderCurve: 'continuous', borderWidth: 1.5,
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: pressed ? colors.surfaceHighlight : colors.surface,
              })}
            >
              <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: selected ? colors.primaryMuted : colors.background, alignItems: 'center', justifyContent: 'center' }}>
                {option.initials
                  ? <Text style={{ fontFamily: typography.family.primary, fontSize: 15, fontWeight: '700', letterSpacing: 0.5, color: selected ? colors.primary : colors.textSecondary }}>{option.initials}</Text>
                  : <DeviceMobile size={25} color={selected ? colors.primary : colors.textSecondary} />}
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={{ fontFamily: typography.family.primary, fontSize: 17, fontWeight: '600', color: colors.textPrimary }}>{option.title}</Text>
                <Text style={{ fontFamily: typography.family.primary, fontSize: 13, lineHeight: 19, color: colors.textSecondary }}>{option.subtitle}</Text>
              </View>
              <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: selected ? 0 : 1.5, borderColor: colors.textTertiary, backgroundColor: selected ? colors.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {selected && <Check size={16} color={colors.textInverse} weight="bold" />}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: 10, paddingHorizontal: 6 }}>
        <Text style={{ fontFamily: typography.family.primary, fontSize: 13, lineHeight: 21, color: colors.textSecondary }}>{t('Cihaz Türkçeyse Türkçe, diğer dillerde İngilizce kullanılır.')}</Text>
        <Text style={{ fontFamily: typography.family.primary, fontSize: 12, lineHeight: 20, color: colors.textSecondary }}>{t('Dil seçimin anında uygulanır ve otomatik kaydedilir.')}</Text>
      </View>
    </ScrollView>
  );
}
