import { radius, spacing } from '../design-system/theme/spacing';
import { controls } from '../design-system/theme/controls';
import { typography } from '../design-system/theme/typography';
import React, { useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Host, Picker } from '@expo/ui';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useAppStore, type NotificationFrequency } from '../store/useAppStore';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { NativeAction, NativeNumberField } from './ui/native-controls';
import { useDurableSave } from './use-durable-save';
import { useUnits } from './use-units';

function dateForTime(time: string) { const [h,m] = time.split(':').map(Number); return new Date(2000,0,1,h,m,0,0); }
function timeForDate(date: Date) { return String(date.getHours()).padStart(2,'0') + ':' + String(date.getMinutes()).padStart(2,'0'); }
export function ReminderEditor({ onSaved, onboarding = false }: { onSaved: () => void; onboarding?: boolean }) {
  const { t } = useTranslation();
  const units = useUnits();
  const durable = useDurableSave(onSaved);
  const { userProfile, notificationFrequency, customNotificationInterval, updateProfile, setNotificationFrequency } = useAppStore();
  const [wake, setWake] = useState(userProfile.wakeUpTime);
  const [bed, setBed] = useState(userProfile.bedTime);
  const [frequency, setFrequency] = useState<NotificationFrequency>(notificationFrequency);
  const [custom, setCustom] = useState(String(Math.round(customNotificationInterval * 60)));
  const [editing, setEditing] = useState<'wake' | 'bed' | null>(null);
  const parsedCustom = /^\d+$/.test(custom.trim()) ? Number(custom) : NaN;
  const valid = wake !== bed && (frequency !== 'custom' || (Number.isInteger(parsedCustom) && parsedCustom >= 15 && parsedCustom <= 1440));
  const picker = (key: 'wake' | 'bed') => <DateTimePicker value={dateForTime(key === 'wake' ? wake : bed)} mode="time"
    display="compact" locale={units.hour12 ? 'en-US' : 'en-GB'} accentColor={colors.primary} themeVariant="light" is24Hour={!units.hour12}
    onValueChange={(_, date) => { if (key === 'wake') setWake(timeForDate(date)); else setBed(timeForDate(date)); setEditing(null); }} onDismiss={() => setEditing(null)} />;
  return <View style={{ gap: spacing.lg }}>
    <Text style={{ fontSize: typography.sizes.body, color: colors.textSecondary }}>{t('Uyurken rahatsız etmeyelim.')}</Text>
    <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, paddingHorizontal: spacing.md }}>
      {(['wake','bed'] as const).map(key => <View key={key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: controls.timeRowHeight, gap: spacing.smPlus }}>
        <Text style={{ color: colors.textPrimary, fontSize: typography.sizes.body }}>{t(key === 'wake' ? 'Uyanma saati' : 'Yatma saati')}</Text>
        {Platform.OS === 'ios' ? picker(key) : <Pressable accessibilityRole="button" onPress={() => setEditing(key)} style={{ padding: spacing.smPlus }}><Text style={{ color: colors.primary, fontSize: typography.sizes.h3 }}>{units.clockText(key === 'wake' ? wake : bed)}</Text></Pressable>}
      </View>)}
    </View>
    {Platform.OS !== 'ios' && editing && picker(editing)}
    <Text style={{ color: colors.textSecondary }}>{t('Hatırlatma sıklığı')}</Text>
    <Host matchContents colorScheme="light" seedColor={colors.primary}>
      <Picker selectedValue={frequency} onValueChange={setFrequency}>
        <Picker.Item label={t('30 dakikada bir')} value="high" /><Picker.Item label={t('Saatte bir')} value="normal" />
        <Picker.Item label={t('İki saatte bir')} value="low" /><Picker.Item label={t('Özel')} value="custom" />
      </Picker>
    </Host>
    {frequency === 'custom' && <NativeNumberField initialValue={custom} label={t('Aralık (dakika)')} onChange={setCustom} testID="reminder-interval" />}
    {!valid && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Saatleri ve hatırlatma aralığını kontrol edin.')}</Text>}
    {durable.failed && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
    <NativeAction label={t(durable.busy ? 'Kaydediliyor…' : durable.failed ? 'Tekrar dene' : onboarding ? 'Devam Et' : 'Kaydet')} disabled={durable.busy || (!durable.failed && !valid)} testID="reminder-save" onPress={() => {
      if (!valid && !durable.failed) return;
      return durable.save(() => {
        updateProfile({ wakeUpTime: wake, bedTime: bed });
        setNotificationFrequency(frequency, frequency === 'custom' ? parsedCustom / 60 : undefined);
      });
    }} />
    <Text style={{ fontSize: typography.sizes.caption, color: colors.textSecondary }}>{t('Hatırlatmalar yatmadan 1 saat önce biter.')}</Text>
  </View>;
}
