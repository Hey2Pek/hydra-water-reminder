import React, { useState } from 'react';
import { TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { TimePartInput } from '../src/components/time-part-input';
import { formatTimePart, sanitizeTimePart, type TimePart } from '../src/core/time-input';

describe('clock digit validation', () => {
  test.each([
    ['hour', '70', '7'], ['hour', '24', '2'], ['hour', '99', '9'],
    ['hour', '23', '23'], ['hour', '00', '00'], ['hour', '7', '7'],
    ['minute', '70', '7'], ['minute', '60', '6'], ['minute', '59', '59'],
    ['minute', '00', '00'], ['minute', '', ''], ['minute', 'a3!', '3'],
  ])('%s draft %s becomes %s immediately', (part, text, expected) => {
    expect(sanitizeTimePart(text, part as TimePart)).toBe(expected);
  });
  it('never changes invalid hours into 23 or invalid minutes into 59', () => {
    expect(formatTimePart('70', 'hour')).toBe('07');
    expect(formatTimePart('70', 'minute')).toBe('07');
    expect(formatTimePart('', 'hour')).toBe('00');
    expect(formatTimePart('7', 'minute')).toBe('07');
  });
  test.each(['hour', 'minute'] as const)('keeps every two-digit %s input in range', part => {
    for (let number = 0; number < 100; number++) {
      const result = sanitizeTimePart(String(number).padStart(2, '0'), part);
      expect(Number(result)).toBeLessThanOrEqual(part === 'hour' ? 23 : 59);
      expect(Number(result)).toBeGreaterThanOrEqual(0);
    }
  });
});

function Field({ part = 'hour' }: { part?: TimePart }) {
  const [value, setValue] = useState('09');
  return <TimePartInput part={part} value={value} onChangeValue={setValue} />;
}

test.each(['hour', 'minute'] as const)('replaces old %s digits and immediately completes 7 as 07', part => {
  let tree!: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<Field part={part} />); });
  const input = () => tree.root.findByType(TextInput);
  expect(input().props.selectTextOnFocus).toBe(true);
  expect(input().props.maxLength).toBe(3);
  act(() => input().props.onChangeText('7'));
  expect(input().props.value).toBe('07');
  act(() => input().props.onChangeText('70'));
  expect(input().props.value).toBe('07');
  act(() => input().props.onBlur({ nativeEvent: {} }));
  expect(input().props.value).toBe('07');
  act(() => input().props.onChangeText(''));
  expect(input().props.value).toBe('');
  act(() => input().props.onChangeText(part === 'hour' ? '23' : '59'));
  expect(input().props.value).toBe(part === 'hour' ? '23' : '59');
  act(() => tree.unmount());
});

it('still allows sequential two-digit entry and completes an unfinished first digit on blur', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<Field />); });
  const input = () => tree.root.findByType(TextInput);
  act(() => input().props.onChangeText('1'));
  expect(input().props.value).toBe('1');
  act(() => input().props.onChangeText('12'));
  expect(input().props.value).toBe('12');
  act(() => input().props.onChangeText('2'));
  act(() => input().props.onBlur({ nativeEvent: {} }));
  expect(input().props.value).toBe('02');
  act(() => tree.unmount());
});
