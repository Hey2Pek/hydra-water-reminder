import React, { useState } from 'react';
import { TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { TimePartInput } from '../src/components/time-part-input';
import { ClockTimeInput } from '../src/components/clock-time-input';
let mockHour12 = false;
jest.mock('../src/components/use-units', () => ({ useUnits: () => ({ hour12: mockHour12 }) }));
jest.mock('@expo/ui', () => {
  const RN = jest.requireActual('react-native');
  const Picker = Object.assign((props: any) => <RN.View {...props} />, { Item: (props: any) => <RN.Text>{props.label}</RN.Text> });
  return { Host: RN.View, Picker };
});
function Field({ part }: { part: 'hour' | 'minute' }) {
  const [value, update] = useState('11'); return <TimePartInput value={value} part={part} onChangeValue={update} />;
}
test.each(['hour','minute'] as const)('first tap replaces existing %s even when native selection is ignored', part => {
  let tree!: renderer.ReactTestRenderer; act(() => { tree = renderer.create(<Field part={part} />); });
  const input = () => tree.root.findByType(TextInput);
  act(() => input().props.onFocus({ nativeEvent: {} }));
  act(() => input().props.onKeyPress({ nativeEvent: { key: '6' } }));
  act(() => input().props.onChangeText('116'));
  expect(input().props.value).toBe('06');
  act(() => input().props.onPressIn({ nativeEvent: {} }));
  act(() => input().props.onChangeText('061'));
  expect(input().props.value).toBe('1');
  act(() => input().props.onChangeText('12')); expect(input().props.value).toBe('12');
  act(() => tree.unmount());
});
test.each(['hour','minute'] as const)('extracts an insertion in the middle without a key event (%s)', part => {
  let tree!: renderer.ReactTestRenderer; act(() => { tree = renderer.create(<Field part={part} />); });
  const input = () => tree.root.findByType(TextInput);
  act(() => input().props.onFocus({ nativeEvent: {} }));
  act(() => input().props.onChangeText('161')); expect(input().props.value).toBe('06');
  act(() => tree.unmount());
});
test('12-hour editing stores correct midnight/noon/PM and allows sequential two digits', () => {
  mockHour12 = true; const update = jest.fn();
  function Clock() { const [hour, setHour] = useState('00'); return <ClockTimeInput hour={hour} minute="00" setMinute={() => {}} label="Clock" setHour={value => { setHour(value); update(value); }} />; }
  let tree!: renderer.ReactTestRenderer; act(() => { tree = renderer.create(<Clock />); });
  const hour = () => tree.root.findAllByType(TextInput)[0];
  expect(hour().props.value).toBe('12');
  const period = () => tree.root.findAll(node => node.props?.selectedValue && typeof node.props.onValueChange === 'function')[0];
  act(() => period().props.onValueChange('PM')); expect(update).toHaveBeenLastCalledWith('12');
  act(() => hour().props.onFocus({ nativeEvent: {} }));
  act(() => hour().props.onChangeText('1')); expect(hour().props.value).toBe('1');
  act(() => hour().props.onChangeText('11')); expect(update).toHaveBeenLastCalledWith('23');
  act(() => period().props.onValueChange('AM')); expect(update).toHaveBeenLastCalledWith('11');
  act(() => tree.unmount()); mockHour12 = false;
});
