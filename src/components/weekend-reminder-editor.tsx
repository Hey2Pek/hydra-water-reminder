import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Host, Picker, Switch } from '@expo/ui';
import { useAppStore, type NotificationFrequency } from '../store/useAppStore';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';
import { typography } from '../design-system/theme/typography';
import { ClockTimeInput } from './clock-time-input';
import { NativeAction, NativeNumberField } from './ui/native-controls';
import { useDurableSave } from './use-durable-save';
import { formatTimePart } from '../core/time-input';
import { isValidWeekendSchedule } from '../core/notifications/reminder-plan';

export function WeekendReminderEditor({ onSaved }: { onSaved: () => void }) {
  const { t } = useTranslation();
  const state = useAppStore();
  const stored = state.weekendReminderSchedule;
  const [enabled, setEnabled] = useState(stored?.enabled ?? false);
  const [wake, setWake] = useState((stored?.wakeUpTime ?? state.userProfile.wakeUpTime).split(':'));
  const [bed, setBed] = useState((stored?.bedTime ?? state.userProfile.bedTime).split(':'));
  const [frequency, setFrequency] = useState<NotificationFrequency>(stored?.notificationFrequency ?? state.notificationFrequency);
  const [minutes, setMinutes] = useState(String(Math.round((stored?.customNotificationInterval ?? state.customNotificationInterval) * 60)));
  const durable = useDurableSave(onSaved);
  const custom = /^\d+$/.test(minutes.trim()) ? Number(minutes) / 60 : NaN;
  const clockValue = (parts: string[]) => `${formatTimePart(parts[0], 'hour')}:${formatTimePart(parts[1], 'minute')}`;
  const schedule = { enabled, wakeUpTime: clockValue(wake), bedTime: clockValue(bed),
    notificationFrequency: frequency, customNotificationInterval: frequency === 'custom' ? custom : 1 };
  const valid = isValidWeekendSchedule(schedule);
  const clock = (label: string, value: string[], update: (parts: string[]) => void) => <View style={{ gap: spacing.sm }}>
    <Text style={{ color: colors.textSecondary }}>{t(label)}</Text>
    <ClockTimeInput hour={value[0]} minute={value[1]} setHour={text => update([text, value[1]])} setMinute={text => update([value[0], text])} label={t(label)}
      inputStyle={{ minHeight: 48, minWidth: 56, textAlign: 'center', borderRadius: 12, backgroundColor: colors.background,
        color: colors.textPrimary, fontSize: typography.sizes.h3 }} />
  </View>;
  return <View style={{ gap: spacing.lg }}>
    <Text style={{ fontSize: typography.sizes.h3, fontWeight: '600', color: colors.textPrimary }}>{t('Hafta sonu düzeni')}</Text>
    <Host matchContents colorScheme="light" seedColor={colors.primary}>
      <Switch value={enabled} onValueChange={setEnabled} label={t('Hafta sonu farklı düzen kullan')} testID="weekend-enabled" />
    </Host>
    <Text style={{ color: colors.textSecondary }}>{t('Cumartesi ve pazar için geçerlidir. Diğer günlerde mevcut düzeniniz kullanılır.')}</Text>
    {enabled && <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
        {clock('Uyanma saati', wake, setWake)}{clock('Yatma saati', bed, setBed)}
      </View>
      <Text style={{ color: colors.textSecondary }}>{t('Hatırlatma sıklığı')}</Text>
      <Host matchContents colorScheme="light" seedColor={colors.primary}>
        <Picker selectedValue={frequency} onValueChange={setFrequency}>
          <Picker.Item label={t('30 dakikada bir')} value="high" /><Picker.Item label={t('Saatte bir')} value="normal" />
          <Picker.Item label={t('İki saatte bir')} value="low" /><Picker.Item label={t('Özel')} value="custom" />
        </Picker>
      </Host>
      {frequency === 'custom' && <NativeNumberField initialValue={minutes} label={t('Aralık (dakika)')} onChange={setMinutes} testID="weekend-interval" />}
      {!valid && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Saatleri ve hatırlatma aralığını kontrol edin.')}</Text>}
      <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.caption }}>{t('Hatırlatmalar yatmadan 1 saat önce biter.')}</Text>
    </>}
    {durable.failed && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
    <NativeAction label={t(durable.busy ? 'Kaydediliyor…' : durable.failed ? 'Tekrar dene' : 'Kaydet')}
      disabled={durable.busy || (enabled && !valid)} testID="weekend-save" onPress={() => durable.save(() => {
        state.setWeekendReminderSchedule(valid ? schedule : null);
      })} />
  </View>;
}
