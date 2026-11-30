import { useEffect, useRef, useState } from 'react';
import { View, Text, type TextStyle } from 'react-native';
import { Host, Picker } from '@expo/ui';
import { TimePartInput } from './time-part-input';
import { useUnits } from './use-units';
import { colors } from '../design-system/theme/colors';
import { formatTimePart } from '../core/time-input';
const hourDraft = (hour: string, hour12: boolean) => hour12 ? String(Number(hour) % 12 || 12).padStart(2, '0') : hour;

/** Edits a local clock; AM/PM is presentation only, persistence stays HH:mm. */
export function ClockTimeInput({ hour, minute, setHour, setMinute, label, inputStyle }: {
  hour: string; minute: string; setHour: (value: string) => void; setMinute: (value: string) => void;
  label: string; inputStyle?: TextStyle;
}) {
  const { hour12 } = useUnits();
  const [draft, setDraft] = useState(() => hourDraft(hour, hour12));
  const lastEmitted = useRef(hour);
  const previousCycle = useRef(hour12);
  useEffect(() => {
    if (hour !== lastEmitted.current || hour12 !== previousCycle.current) setDraft(hourDraft(hour, hour12));
    lastEmitted.current = hour; previousCycle.current = hour12;
  // Only an external value or format change resets an unfinished typed digit.
  }, [hour, hour12]);
  const pm = Number(hour) >= 12;
  return <View style={{ gap: 6, minWidth: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <TimePartInput value={draft} part="hour" hour12={hour12} style={[inputStyle, { width: undefined, flex: 1, minWidth: 32 }]}
        accessibilityLabel={label + ' · ' + (hour12 ? '1–12' : '0–23')}
        onChangeValue={text => { setDraft(text); const canonical = hour12 ? Number(text || 12) % 12 + (pm ? 12 : 0) : Number(text || 0);
          lastEmitted.current = formatTimePart(String(canonical), 'hour'); setHour(lastEmitted.current); }} />
      <Text style={{ color: colors.textPrimary, fontSize: inputStyle?.fontSize ?? 24, fontWeight: '600' }}>:</Text>
      <TimePartInput value={minute} part="minute" style={[inputStyle, { width: undefined, flex: 1, minWidth: 32 }]} accessibilityLabel={label + ' · 0–59'} onChangeValue={setMinute} />
    </View>
    {hour12 && <Host matchContents colorScheme="light" seedColor={colors.primary}>
      <Picker selectedValue={pm ? 'PM' : 'AM'} onValueChange={period => {
        const value = Number(hour) % 12 + (period === 'PM' ? 12 : 0); setHour(String(value).padStart(2, '0'));
      }}><Picker.Item label="AM" value="AM" /><Picker.Item label="PM" value="PM" /></Picker>
    </Host>}
  </View>;
}
