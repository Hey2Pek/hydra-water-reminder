import { View, Text } from 'react-native';
import type { DailyWaterSchedule } from '../core/daily-water-schedule';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';
import { typography } from '../design-system/theme/typography';
import { useTranslation } from '../i18n';
import { HydraLogo } from './hydra-logo';
import { useUnits } from './use-units';

export function DailyWaterPlan({ plan, remindersPaused }: {
  plan: DailyWaterSchedule; remindersPaused: boolean;
}) {
  const { t } = useTranslation();
  const units = useUnits();
  const hasUpcoming = plan.slots.some(slot => !slot.isPast);
  return <View testID="daily-water-plan" style={{ gap: spacing.smPlus }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.smPlus }}>
      <HydraLogo size={28} />
      <Text style={{ fontSize: typography.sizes.caption, fontWeight: '600', letterSpacing: 1.5, color: colors.textSecondary }}>
        {t('BUGÜNKÜ PLANINIZ')}
      </Text>
    </View>
    {plan.remainingMl <= 0 ? <Text style={{ color: colors.secondary }}>{t('Bugünkü su hedefinize ulaştınız.')}</Text> : <>
      <Text style={{ fontSize: typography.sizes.caption, color: colors.textSecondary, lineHeight: 20 }}>
        {t('Esnek bir plandır; kendinizi zorlamayın.')}
      </Text>
      {remindersPaused && <Text style={{ fontSize: typography.sizes.caption, color: colors.textTertiary }}>
        {t('Hatırlatmalar kapalı; planı takip edebilirsiniz.')}
      </Text>}
      {!hasUpcoming ? <Text style={{ color: colors.textSecondary, lineHeight: 20 }}>{t('Bugünkü plan saatleri bitti. Kalan hedefi tamamlamaya zorlamayın.')}</Text> : <>
        {plan.slots.map(slot => <View key={slot.timestamp} testID={`water-plan-${slot.label}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.smPlus,
            paddingHorizontal: spacing.smPlus, borderRadius: 12, backgroundColor: slot.isNext ? colors.primaryMuted : 'transparent',
            opacity: slot.isPast ? 0.45 : 1 }}>
          <Text style={{ width: units.hour12 ? 82 : 48, fontSize: typography.sizes.caption, fontVariant: ['tabular-nums'], color: slot.isNext ? colors.primary : colors.textSecondary }}>{units.clockText(slot.label)}</Text>
          <HydraLogo size={22} />
          <Text selectable style={{ flex: 1, fontSize: typography.sizes.body, fontWeight: slot.isNext ? '600' : '400',
            color: slot.isNext ? colors.primary : colors.textPrimary, fontVariant: ['tabular-nums'] }}>{units.waterText(slot.amount)}</Text>
          {slot.isNext && <Text style={{ color: colors.primary, fontSize: typography.sizes.caption }}>{t('Sıradaki')}</Text>}
        </View>)}
        {plan.unallocatedMl > 0 && <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.caption, lineHeight: 20 }}>
          {t('Kalan hedefi kısa sürede tamamlamaya çalışmayın; planın tamamı kalan saatlere sıkıştırılmaz.')}
        </Text>}
      </>}
    </>}
  </View>;
}
