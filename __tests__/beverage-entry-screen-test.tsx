import React from 'react';
import { TextInput, TouchableOpacity, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { BeverageEntry } from '../src/components/BeverageEntry';

jest.mock('../src/i18n', () => ({ useTranslation: () => ({ t: (text: string) => text }) }));
jest.mock('@expo/ui', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const RN = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Host: RN.View, Column: RN.View, Row: RN.View,
    useNativeState: (initial: string) => React.useRef({ value: initial }).current,
    TextInput: ({ value, onChangeText, ...props }: any) => <RN.TextInput {...props}
      value={value.value} onChangeText={(text: string) => { value.value = text; onChangeText(text); }} />,
    Button: ({ label, ...props }: any) => <RN.TouchableOpacity {...props}><RN.Text>{label}</RN.Text></RN.TouchableOpacity>,
  };
});

function mount(onAdd = jest.fn()) {
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<BeverageEntry onAdd={onAdd} />); });
  const choose = (label: string) => act(() => {
    tree!.root.findAllByType(TouchableOpacity).find((node) => node.props.accessibilityLabel === label)!.props.onPress();
  });
  const input = () => tree!.root.findByType(TextInput);
  const submit = () => tree!.root.findAllByType(TouchableOpacity).find((node) => node.props.testID === 'beverage-submit')!;
  const text = () => tree!.root.findAllByType(Text).map((node) => node.props.children).flat().join(' ');
  return { tree: tree!, choose, input, submit, text, onAdd };
}

it('selects a drink without saving, preserves invalid input and confirms the real amount', () => {
  const view = mount();
  expect(view.text()).not.toContain('Nötr');
  expect(view.text()).toContain('hedefi yükseltmez');
  view.choose('Filtre Kahve');
  expect(view.onAdd).not.toHaveBeenCalled();
  expect(view.input().props.value).toBe('240');
  act(() => view.input().props.onChangeText('250abc'));
  expect(view.input().props.value).toBe('250abc');
  expect(view.submit().props.disabled).toBe(true);
  act(() => view.submit().props.onPress());
  expect(view.onAdd).not.toHaveBeenCalled();
  act(() => view.input().props.onChangeText('180,5'));
  expect(view.submit().props.disabled).toBe(false);
  act(() => view.submit().props.onPress());
  expect(view.onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'filter_coffee' }), 180.5);
  act(() => view.tree.unmount());
});
it('clearly marks alcohol as log-only without an automatic water debt', () => {
  const view = mount();
  view.choose('Bira');
  expect(view.text()).toContain('sıvı ilerlemesine sayılmaz');
  expect(view.text()).toContain('Sıvı kaybını artırabilir');
  expect(view.text()).toContain('hedefe sabit bir miktar eklenmez');
  expect(view.text()).not.toContain('+120');
  act(() => view.submit().props.onPress());
  expect(view.onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'beer' }), 330);
  act(() => view.tree.unmount());
});
it('uses editable presets instead of silently logging a serving', () => {
  const view = mount();
  view.choose('Espresso');
  const button = view.tree.root.findAllByType(TouchableOpacity).find((node) =>
    node.findAllByType(Text).some((text) => text.props.children === '60 ml'))!;
  act(() => button.props.onPress());
  expect(view.input().props.value).toBe('60');
  expect(view.onAdd).not.toHaveBeenCalled();
  act(() => view.submit().props.onPress());
  expect(view.onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'espresso' }), 60);
  act(() => view.tree.unmount());
});
