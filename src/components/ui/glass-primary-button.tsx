import React from 'react';
import { Pressable, Text, TouchableOpacity, StyleSheet, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { AdaptiveGlassSurface, useLiquidGlass } from './liquid-glass';
import { colors } from '../../design-system/theme/colors';
import { glassLayout, radius } from '../../design-system/theme/spacing';

// Layout spacing belongs outside the material, not inside its touchable content.
function separateButtonLayout(style: StyleProp<ViewStyle>) {
  const content = { ...StyleSheet.flatten(style) };
  const layout: ViewStyle = {};
  const keys = ['margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight',
    'marginHorizontal', 'marginVertical', 'marginStart', 'marginEnd', 'width', 'alignSelf'] as const;
  for (const key of keys) {
    if (content[key] !== undefined) Object.assign(layout, { [key]: content[key] });
    delete content[key];
  }
  return { layout, content };
}

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style: StyleProp<ViewStyle>;
  textStyle: StyleProp<TextStyle>;
  testID?: string;
}
export function GlassPrimaryButton({ label, onPress, disabled, style, textStyle, testID }: Props) {
  const glass = useLiquidGlass();
  if (!glass || disabled) {
    return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      testID={testID} onPress={onPress} disabled={disabled} activeOpacity={0.8} style={style}>
      <Text style={textStyle}>{label}</Text>
    </TouchableOpacity>;
  }
  const { layout, content } = separateButtonLayout(style);
  return (
    <AdaptiveGlassSurface isInteractive tintColor={colors.primary}
      style={[{ width: '100%', borderRadius: content.borderRadius ?? radius.lg, borderCurve: 'continuous' }, layout]}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} testID={testID} onPress={onPress}
        style={({ pressed }) => [content, {
          minHeight: glassLayout.actionSize, alignItems: 'center', justifyContent: 'center',
          backgroundColor: pressed ? colors.glassPressed : 'transparent',
          borderWidth: 0, elevation: 0, shadowOpacity: 0,
        }]}>
        <Text style={[textStyle, { color: colors.textInverse, textAlign: 'center' }]}>{label}</Text>
      </Pressable>
    </AdaptiveGlassSurface>
  );
}
