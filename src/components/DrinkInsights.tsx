import React from 'react';
import { View, Text } from 'react-native';
import { useTranslation } from '../i18n';
import { getBeverageById } from '../core/beverageCatalog';
import { summarizeDrinkNutrition } from '../core/beverage-nutrition';
import { useAppStore } from '../store/useAppStore';
import { colors } from '../design-system/theme/colors';
import { spacing, radius } from '../design-system/theme/spacing';
export function DrinkInsights() {
  const { t } = useTranslation();
  const logs = useAppStore(s => s.todayBeverageLogs);
  const profile = useAppStore(s => s.userProfile);
  const summary = summarizeDrinkNutrition(logs, profile);
  if (logs.length === 0 || logs.every(log => getBeverageById(log.beverageId)?.category === 'alcohol')) return null;
  return <View testID="drink-insights" style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.sm }}>
    <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '600' }}>{t('İçecek tercihleri')}</Text>
    <Text selectable style={{ color: colors.textSecondary }}>{t('Kayıtlı kafein: yaklaşık {0} mg', { 0: summary.caffeineMg })}</Text>
    <Text selectable style={{ color: colors.textSecondary }}>{t('Kayıtlı serbest şeker: yaklaşık {0} g', { 0: summary.freeSugarG })}</Text>
    {(summary.unknownCaffeine > 0 || summary.unknownSugar > 0) && <Text selectable style={{ color: colors.textSecondary }}>
      {t('Bazı içerikler bilinmiyor; bilinmeyen miktarlar sıfır sayılmaz. Toplamlar eksik olabilir.')}</Text>}
    {summary.highCaffeine && <Text accessibilityRole="alert" selectable style={{ color: colors.warning }}>
      {t('Kayıtlı kafein, grubunuz için genel değerlendirme referansına ulaştı. Bu kişisel güvenlik sınırı değildir; daha fazla kafein yerine suyu tercih edin.')}</Text>}
    {summary.hasSugaryDrinks && <Text selectable style={{ color: colors.warning }}>
      {t('Şekerli içecekler sıvı sağlar; bu onları sağlıklı bir tercih yapmaz. Bir sonraki şekerli içecek yerine suyu tercih edebilirsiniz.')}</Text>}
    {summary.highRecordedSugar && <Text selectable style={{ color: colors.warning }}>
      {t('Yalnızca kayıtlı içeceklerde en az 25 g serbest şeker var. WHO’nun 2000 kcal örneğindeki 25–50 g değerleri tüm beslenmeyi kapsar; kişisel içecek bütçesi değildir.')}</Text>}
    <Text selectable style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 18 }}>
      {t('Değerler ürün ve hazırlanışa göre değişen tahminlerdir. Yemekler ve eklenmemiş kayıtlar bilinmez; bu kart genel sağlığınızı değerlendirmez.')}</Text>
  </View>;
}
