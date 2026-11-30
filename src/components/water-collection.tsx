import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CheckCircle, Drop, LockSimple } from 'phosphor-react-native';
import { useAppStore, flushAppStore } from '../store/useAppStore';
import { useTranslation } from '../i18n';
import { waterCollectionProgress } from '../core/water-collection';
import { getLogicalDate } from '../core/logical-date';
import { waterAppearances, waterAppearanceIds, type WaterAppearanceId } from '../design-system/theme/water-appearances';
import { colors } from '../design-system/theme/colors';
import { radius, spacing } from '../design-system/theme/spacing';
import { typography } from '../design-system/theme/typography';

export function WaterCollection() {
  const { t } = useTranslation();
  const state = useAppStore();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const today = getLogicalDate();
  const progress = waterCollectionProgress(state.history, { date: today, goal: state.dailyGoal,
    consumed: state.lastResetDate === today ? state.consumed : 0, trackingMode: 'water' });
  const weeks = state.waterCollection.qualifiedWeeks.length;
  const select = async (id: WaterAppearanceId) => {
    if (busy) return;
    setBusy(true); setFailed(false);
    try { state.selectWaterAppearance(id); await flushAppStore(); }
    catch { setFailed(true); }
    finally { setBusy(false); }
  };
  return <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
    <Text style={{ color: colors.textPrimary, fontSize: typography.sizes.h3, fontWeight: '600' }}>{t('Koleksiyonum')}</Text>
    <Text selectable style={{ color: colors.textSecondary }}>{t('Bu hafta {0}/5 gün · {1} başarılı hafta', { 0: Math.min(5, progress.currentDays), 1: weeks })}</Text>
    <Text style={{ color: colors.textSecondary, lineHeight: 21 }}>{t('Haftanın 5 gününde hedefinizin en az %80’ine ulaşın. Günlerin art arda olması gerekmez.')}</Text>
    {/* Artwork-led appearance tiles need live color/drop previews, not settings rows. */}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.smPlus }}>
      {waterAppearanceIds.map(id => {
        const item = waterAppearances[id];
        const unlocked = weeks >= item.weeks;
        const selected = state.waterCollection.selected === id;
        return <Pressable key={id} testID={`appearance-${id}`} disabled={!unlocked || busy}
          accessibilityRole="button" accessibilityState={{ selected, disabled: !unlocked || busy, busy }}
          accessibilityLabel={t(item.title) + '. ' + t(selected ? 'Seçili' : unlocked ? 'Kullanılabilir' : '{0} başarılı haftada açılır', { 0: item.weeks })}
          onPress={() => { void select(id); }} style={({ pressed }) => ({ flexBasis: '45%', flexGrow: 1, minWidth: 120,
            padding: spacing.md, alignItems: 'center', gap: spacing.sm, borderRadius: radius.card, borderCurve: 'continuous',
            backgroundColor: selected ? colors.surfaceHighlight : colors.surface,
            borderWidth: selected ? 2 : 1, borderColor: selected ? colors.primary : colors.border,
            opacity: pressed || busy ? 0.7 : 1 })}>
          <View style={{ width: 76, height: 76, borderRadius: 38, justifyContent: 'center', alignItems: 'center',
            backgroundColor: item.water[1] + '33', overflow: 'hidden' }}>
            <Drop size={42} weight={item.drop} color={item.water[0]} />
          </View>
          <Text style={{ color: colors.textPrimary, fontWeight: '600', textAlign: 'center' }}>{t(item.title)}</Text>
          <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'center' }}>
            {unlocked ? <CheckCircle size={14} color={colors.primary} weight={selected ? 'fill' : 'regular'} /> : <LockSimple size={14} color={colors.textSecondary} />}
            <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.caption, textAlign: 'center', flexShrink: 1 }}>
              {t(selected ? 'Seçili' : unlocked ? 'Kullan' : '{0} başarılı hafta', { 0: item.weeks })}
            </Text>
          </View>
        </Pressable>;
      })}
    </View>
    {failed && <View style={{ gap: spacing.sm }}>
      <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Görünüm kaydedilemedi. Tekrar deneyin.')}</Text>
      <Pressable accessibilityRole="button" onPress={() => { void select(state.waterCollection.selected); }} style={{ paddingVertical: spacing.sm }}>
        <Text style={{ color: colors.primary }}>{t('Tekrar dene')}</Text>
      </Pressable>
    </View>}
    {state.dailyGoal <= 0 && <Text style={{ color: colors.textSecondary }}>{t('Hedefsiz takipte haftalık ödül hesaplanmaz. Açtığınız görünümler sizde kalır.')}</Text>}
    <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.caption, lineHeight: 19 }}>
      {t('Daha fazla su ekstra ödül getirmez. Görünüm ana ekrandaki suya, damla simgesine ve widget’a uygulanır. Kazanılanlar seri bozulunca kilitlenmez.')}
    </Text>
  </View>;
}
