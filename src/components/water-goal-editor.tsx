import { radius, spacing } from '../design-system/theme/spacing';
import { controls } from '../design-system/theme/controls';
import { typography } from '../design-system/theme/typography';
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { isValidWaterGoal } from '../core/water-plan';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { NativeAction, NativeNumberField } from './ui/native-controls';
import { useDurableSave } from './use-durable-save';
import { useUnits } from './use-units';
import { decimalInput, waterMl, waterValue } from '../core/units';

export function WaterGoalEditor({ onSaved, requireChoice = false }: { onSaved: () => void; requireChoice?: boolean }) {
  const { t } = useTranslation();
  const units = useUnits();
  const durable = useDurableSave(onSaved);
  const goal = useAppStore(s => s.waterGoalMl);
  const dailyGoal = useAppStore(s => s.dailyGoal);
  const save = useAppStore(s => s.setWaterGoal);
  const calculate = useAppStore(s => s.useCalculatedWaterGoal);
  const [draft, setDraft] = useState(requireChoice ? '' : goal > 0 ? String(Math.round(waterValue(goal, units.water) * 100) / 100) : '');
  const previousUnit = useRef(units.water);
  useEffect(() => {
    if (previousUnit.current === units.water) return;
    const entered = decimalInput(draft);
    if (entered !== null) {
      const canonical = Math.round(waterMl(entered, previousUnit.current));
      setDraft(String(Math.round(waterValue(canonical, units.water) * 100) / 100));
    }
    previousUnit.current = units.water;
  }, [units.water, draft]);
  const [selected, setSelected] = useState<number | null>(requireChoice ? null : goal);
  const [custom, setCustom] = useState(false);
  const input = decimalInput(draft);
  const parsed = input === null || (units.water === 'ml' && !/^\d+$/.test(draft.trim())) ? NaN : Math.round(waterMl(input, units.water));
  const value = custom ? parsed : selected;
  const valid = isValidWaterGoal(value) && value > 0;
  return <View style={{ gap: spacing.mdPlus }}>
    <NativeAction label={t('Profilime göre hesapla')} variant="outlined" testID="water-goal-calculate" disabled={durable.busy}
      onPress={() => durable.save(() => calculate())} />
    <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.body, lineHeight: 23 }}>{t('Size uygun bir günlük su hedefi seçin.')}</Text>
    {dailyGoal > goal && <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.caption }}>{t('Bugüne eklediğiniz egzersiz miktarı ayrıca korunur.')}</Text>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.smPlus }}>
      {[1000, 1500, 2000, 2500].map(amount => <Pressable key={amount} accessibilityRole="button"
        accessibilityLabel={units.waterText(amount)} accessibilityState={{ selected: !custom && selected === amount }}
        testID={'water-goal-' + amount} disabled={durable.locked} onPress={() => { setSelected(amount); setCustom(false); }}
        style={{ width: '47%', minHeight: controls.goalTileHeight, borderRadius: radius.card, alignItems: 'center', justifyContent: 'center',
          backgroundColor: !custom && selected === amount ? colors.primaryMuted : colors.surface,
          borderColor: !custom && selected === amount ? colors.primary : colors.border, borderWidth: 1 }}>
        <Text style={{ fontSize: typography.sizes.h3, fontWeight: '600', color: colors.textPrimary }}>{units.waterNumber(amount)} <Text style={{ fontSize: typography.sizes.caption, color: colors.textSecondary }}>{units.waterUnit}</Text></Text>
      </Pressable>)}
    </View>
    <NativeAction label={t('Farklı miktar')} variant="outlined" disabled={durable.locked} onPress={() => { setCustom(true); setSelected(null); }} testID="water-goal-custom" />
    {custom && <NativeNumberField label={t('Günlük hedef ({0})', { 0: units.waterUnit })} decimal={units.water !== 'ml'} initialValue={draft} onChange={setDraft} testID="water-goal-input" disabled={durable.locked} />}
    {custom && draft.length > 0 && !valid && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Geçerli bir miktar girin.')}</Text>}
    {durable.failed && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
    <NativeAction label={t(durable.busy ? 'Kaydediliyor…' : durable.failed ? 'Tekrar dene' : requireChoice ? 'Devam Et' : 'Kaydet')} disabled={durable.busy || (!durable.failed && !valid)} testID="water-goal-save"
      onPress={() => { if (durable.failed || (valid && typeof value === 'number')) return durable.save(() => save(value ?? 0)); }} />
    <NativeAction label={t('Hedef koymadan takip et')} variant="text" testID="water-goal-off" disabled={durable.locked} onPress={() => durable.save(() => save(0))} />
    <Text style={{ fontSize: typography.sizes.caption, color: colors.textSecondary, lineHeight: 18 }}>{t('Bu bir alışkanlık hedefidir; tıbbi öneri değildir.')}</Text>
  </View>;
}
