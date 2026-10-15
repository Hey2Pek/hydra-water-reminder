import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Host, Column, Button, TextInput, useNativeState } from '@expo/ui';
import { useAppStore } from '../store/useAppStore';
import { isValidFluidPlan } from '../core/fluid-plan';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';
export function FluidPlanSettings() {
  const { t } = useTranslation();
  const profile = useAppStore(s => s.userProfile);
  const manual = useAppStore(s => s.manualFluidGoalMl);
  const setGoal = useAppStore(s => s.setManualFluidGoal);
  const updateProfile = useAppStore(s => s.updateProfile);
  const waterHabit = useAppStore(s => s.waterHabitGoalMl);
  const setWaterHabit = useAppStore(s => s.setWaterHabitGoal);
  const waterNativeDraft = useNativeState(waterHabit ? String(waterHabit) : '');
  const [waterDraft, setWaterDraft] = useState(waterHabit ? String(waterHabit) : '');
  const waterAmount = /^\d+$/.test(waterDraft.trim()) ? Number(waterDraft.trim()) : NaN;
  const waterValid = isValidFluidPlan(waterAmount) && waterAmount > 0;
  const nativeDraft = useNativeState(manual && manual > 0 ? String(manual) : '');
  const [draft, setDraft] = useState(manual && manual > 0 ? String(manual) : '');
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [width, setWidth] = useState<number | undefined>();
  const amount = /^\d+$/.test(draft.trim()) ? Number(draft.trim()) : NaN;
  const valid = isValidFluidPlan(amount) && amount > 0;
  return <View style={{ gap: spacing.sm, padding: spacing.md }} onLayout={event => setWidth(Math.max(0, event.nativeEvent.layout.width - spacing.md * 2))}>
    <Text selectable style={{ color: colors.textSecondary, lineHeight: 20 }}>{t('Bu bir sıvı planıdır, zorunlu sade su miktarı değildir. Sağlık uzmanınızın önerisi veya kısıtlaması önceliklidir.')}</Text>
    <Text selectable style={{ color: colors.textSecondary }}>{t(manual === null ? 'Referans planı kullanılıyor' : manual === 0 ? 'Hedefsiz izleme' : 'Kişisel plan kullanılıyor')}</Text>
    <Host matchContents={{ vertical: true }} colorScheme="light" seedColor={colors.primary} style={{ width: '100%' }}>
      <Column spacing={12} style={{ width }}>
        <Button testID="plan-expand" variant="outlined" label={t(expanded ? 'Plan ayarlarını gizle' : 'Planı düzenle')} onPress={() => setExpanded(!expanded)} />
        {expanded && <>
          <Button testID="plan-reference" variant="outlined" label={t('Referans planına dön')} onPress={() => { setGoal(null); setSaved(true); }} />
          <TextInput testID="manual-fluid-goal" value={nativeDraft} onChangeText={value => { setDraft(value); setSaved(false); }}
            keyboardType="number-pad" placeholder={t('Kişisel sıvı planı (ml)')} style={{ width }} />
          <Button testID="plan-save" label={t('Kişisel planı kaydet')} disabled={!valid} onPress={() => { if(valid) { setGoal(amount); setSaved(true); } }} />
          <Button testID="plan-tracking" variant="outlined" label={t('Hedefsiz izle; miktar önerme')} onPress={() => { setGoal(0); setSaved(true); }} />
          <TextInput testID="water-habit-goal" value={waterNativeDraft} onChangeText={setWaterDraft}
            keyboardType="number-pad" placeholder={t('İsteğe bağlı sade su alışkanlığı (ml)')} style={{ width }} />
          <Button testID="water-habit-save" variant="outlined" label={t('Su alışkanlığı hedefini kaydet')} disabled={!waterValid}
            onPress={() => { if(waterValid) { setWaterHabit(waterAmount); setSaved(true); } }} />
          <Button testID="water-habit-off" variant="outlined" label={t('Su alışkanlığı hedefini kaldır')} onPress={() => { setWaterHabit(null); setSaved(true); }} />
          {profile.age !== null && profile.age >= 18 && <>
            <Button variant="outlined" label={t('Standart yetişkin referansı')} onPress={() => updateProfile({ lifeStage: 'standard' })} />
            <Button variant="outlined" label={t('Gebelik referansı')} onPress={() => updateProfile({ lifeStage: 'pregnant' })} />
            <Button variant="outlined" label={t('Emzirme referansı')} onPress={() => updateProfile({ lifeStage: 'breastfeeding' })} />
          </>}
        </>}
      </Column>
    </Host>
    {expanded && !valid && draft.length > 0 && <Text selectable accessibilityRole="alert" style={{ color: colors.error }}>{t('250–10000 ml arasında tam sayı girin. Bu aralık bir güvenlik veya tüketim önerisi değildir.')}</Text>}
    {saved && <Text selectable accessibilityLiveRegion="polite" style={{ color: colors.textSecondary }}>{t('Plan kaydedildi.')}</Text>}
  </View>;
}
