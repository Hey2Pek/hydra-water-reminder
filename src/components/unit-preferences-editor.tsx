import { useState } from 'react';
import { View, Text } from 'react-native';
import { Host, Picker } from '@expo/ui';
import { useAppStore } from '../store/useAppStore';
import { defaultUnitPreferences, resolveUnits, waterLabel, clockLabel, type UnitPreferences } from '../core/units';
import { useTranslation } from '../i18n';
import { useUnits } from './use-units';
import { useDurableSave } from './use-durable-save';
import { NativeAction } from './ui/native-controls';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';

export function UnitPreferencesEditor({ onSaved }: { onSaved: () => void }) {
  const { t } = useTranslation();
  const stored = useAppStore(s => s.unitPreferences);
  const save = useAppStore(s => s.setUnitPreferences);
  const [draft, setDraft] = useState<UnitPreferences>(stored ?? defaultUnitPreferences);
  const units = useUnits();
  const region = useAppStore(s => s.regionalSettings);
  const preview = resolveUnits(draft, region);
  const durable = useDurableSave(onSaved);
  const rows: { key: keyof UnitPreferences; title: string; choices: [string, string][] }[] = [
    { key: 'water', title: 'Su birimi', choices: [['ml', 'ml'], ['us-fl-oz', 'US fl oz']] },
    { key: 'body', title: 'Boy, kilo ve mesafe', choices: [['metric', 'cm · kg · km'], ['imperial', 'ft/in · lb · mi']] },
    { key: 'clock', title: 'Saat biçimi', choices: [['24h', '24 saat'], ['12h', '12 saat · AM/PM']] },
    { key: 'temperature', title: 'Sıcaklık', choices: [['celsius', '°C'], ['fahrenheit', '°F']] },
  ];
  return <View style={{ gap: spacing.lg }}>
    <Text style={{ color: colors.textSecondary, lineHeight: 22 }}>{t('Otomatik seçim telefonunuzun bölge ve biçim ayarlarını kullanır; konum izni gerekmez.')}</Text>
    {rows.map(row => <View key={row.key} style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 16, backgroundColor: colors.surface }}>
      <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{t(row.title)}</Text>
      <Host matchContents colorScheme="light" seedColor={colors.primary}>
        <Picker testID={'unit-' + row.key} selectedValue={draft[row.key]} enabled={!durable.locked}
          onValueChange={value => setDraft(previous => ({ ...previous, [row.key]: value }))}>
          <Picker.Item label={t('Otomatik')} value="system" />
          {row.choices.map(([value, label]) => <Picker.Item key={value} label={t(label)} value={value} />)}
        </Picker>
      </Host>
    </View>)}
    <Text style={{ color: colors.textSecondary }}>{t('Birim değiştirmek kayıtlarınızın miktarını veya su hedefinizi değiştirmez.')}</Text>
    <Text style={{ color: colors.textTertiary }}>{t('Önizleme')}: {waterLabel(250, preview, units.locale)} · {clockLabel('18:30', preview.hour12)}</Text>
    {durable.failed && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
    <NativeAction testID="units-save" label={t(durable.busy ? 'Kaydediliyor…' : durable.failed ? 'Tekrar dene' : 'Kaydet')}
      disabled={durable.busy} onPress={() => durable.save(() => save(draft))} />
  </View>;
}
