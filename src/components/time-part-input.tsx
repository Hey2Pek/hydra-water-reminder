import { TextInput, type TextInputProps } from 'react-native';
import { useRef, useState } from 'react';
import { formatTimePart, sanitizeTimePart, type TimePart } from '../core/time-input';

type Props = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  value: string;
  part: TimePart;
  onChangeValue: (value: string) => void;
  hour12?: boolean;
};

/** Select the old value on focus, so the first digit replaces it without deleting. */
export function TimePartInput({ value, part, hour12 = false, onChangeValue, onBlur, onFocus, onPressIn, onKeyPress, ...props }: Props) {
  const replaceNext = useRef(false);
  const key = useRef<string | null>(null);
  const [selection, setSelection] = useState<{ start: number; end: number }>();
  const select = () => { replaceNext.current = true; key.current = null; setSelection({ start: 0, end: value.length }); };
  return <TextInput {...props} value={value} selectTextOnFocus keyboardType="number-pad"
    maxLength={3} selection={selection} autoCorrect={false} autoComplete="off"
    onFocus={event => { select(); onFocus?.(event); }}
    onPressIn={event => { select(); onPressIn?.(event); }}
    onKeyPress={event => { key.current = event.nativeEvent.key; onKeyPress?.(event); }}
    onChangeText={text => {
      if (replaceNext.current && text) {
        // Selection can be ignored by iOS on the first numeric-keyboard tap.
        // Allow one extra native character and extract the insertion explicitly.
        if (key.current && /^\d$/.test(key.current)) text = key.current;
        else if (text.length > value.length) {
          let start = 0, end = text.length, oldEnd = value.length;
          while (start < value.length && text[start] === value[start]) start++;
          while (oldEnd > start && end > start && text[end - 1] === value[oldEnd - 1]) { end--; oldEnd--; }
          text = text.slice(start, end);
        }
      }
      replaceNext.current = false; key.current = null; setSelection(undefined);
      const draft = sanitizeTimePart(text, part, hour12);
      // 7 can only mean 07, while 1 must remain editable so the user can type 12.
      const cannotBeTens = draft.length === 1 && Number(draft) > (part === 'hour' ? hour12 ? 1 : 2 : 5);
      onChangeValue(cannotBeTens ? formatTimePart(draft, part, hour12) : draft);
    }}
    onBlur={event => { replaceNext.current = false; setSelection(undefined); onChangeValue(formatTimePart(value, part, hour12)); onBlur?.(event); }} />;
}
