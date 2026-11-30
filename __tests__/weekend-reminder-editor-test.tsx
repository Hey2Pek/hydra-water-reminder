import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { WeekendReminderEditor } from '../src/components/weekend-reminder-editor';

const mockSave = jest.fn();
const mockState = { weekendReminderSchedule: null, userProfile: { wakeUpTime: '07:00', bedTime: '23:00' },
  notificationFrequency: 'normal', customNotificationInterval: 1, setWeekendReminderSchedule: mockSave };
jest.mock('../src/store/useAppStore', () => ({ useAppStore: () => mockState, flushAppStore: jest.fn(async () => {}) }));
jest.mock('../src/i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@expo/ui', () => {
  const RN = jest.requireActual('react-native');
  const Picker = Object.assign(({ children, ...props }: any) => <RN.View {...props}>{children}</RN.View>, {
    Item: ({ label }: any) => <RN.Text>{label}</RN.Text>,
  });
  return { Host: RN.View, Picker, Switch: RN.Switch };
});
jest.mock('../src/components/ui/native-controls', () => {
  const RN = jest.requireActual('react-native');
  return { NativeAction: ({ label, ...props }: any) => <RN.Pressable {...props}><RN.Text>{label}</RN.Text></RN.Pressable>,
    NativeNumberField: ({ initialValue, onChange, ...props }: any) => <RN.TextInput {...props} defaultValue={initialValue} onChange={onChange} /> };
});
beforeEach(() => jest.clearAllMocks());
function screen() {
  let tree!: renderer.ReactTestRenderer;
  const done = jest.fn(); act(() => { tree = renderer.create(<WeekendReminderEditor onSaved={done} />); });
  const node = (id: string) => tree.root.findAll(item => item.props.testID === id && (item.props.onPress || item.props.onValueChange || item.props.onChange))[0];
  return { tree, node, done };
}
it('starts off without exposing extra clock/frequency fields', () => {
  const { tree, node } = screen(); expect(node('weekend-enabled').props.value).toBe(false);
  expect(tree.root.findAll(item => item.props.accessibilityLabel?.includes(' · Saat'))).toHaveLength(0);
  act(() => tree.unmount());
});
it('saves an enabled weekend schedule only after durable storage succeeds', async () => {
  const { tree, node, done } = screen();
  act(() => node('weekend-enabled').props.onValueChange(true));
  await act(async () => { await node('weekend-save').props.onPress(); });
  expect(mockSave).toHaveBeenCalledWith({ enabled: true, wakeUpTime: '07:00', bedTime: '23:00', notificationFrequency: 'normal', customNotificationInterval: 1 });
  expect(done).toHaveBeenCalledTimes(1); act(() => tree.unmount());
});
it('rejects an invalid custom interval and accepts 90 minutes', async () => {
  const { tree, node } = screen();
  act(() => node('weekend-enabled').props.onValueChange(true));
  const picker = tree.root.findAll(item => item.props.selectedValue === 'normal' && item.props.onValueChange)[0];
  act(() => picker.props.onValueChange('custom'));
  act(() => node('weekend-interval').props.onChange('0'));
  expect(node('weekend-save').props.disabled).toBe(true);
  act(() => node('weekend-interval').props.onChange('90'));
  expect(node('weekend-save').props.disabled).toBe(false);
  await act(async () => { await node('weekend-save').props.onPress(); });
  expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ notificationFrequency: 'custom', customNotificationInterval: 1.5 }));
  act(() => tree.unmount());
});
