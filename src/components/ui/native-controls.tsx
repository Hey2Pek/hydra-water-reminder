import { radius, spacing } from '../../design-system/theme/spacing';
import { controls } from '../../design-system/theme/controls';
import { typography } from '../../design-system/theme/typography';
import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Host, Column, Button, TextInput, useNativeState } from '@expo/ui';
import { colors } from '../../design-system/theme/colors';

export function NativeNumberField({ label, initialValue = '', onChange, testID, decimal = false, disabled = false }: {
  label: string; initialValue?: string; onChange: (value: string) => void; testID?: string; decimal?: boolean; disabled?: boolean;
}) {
  const value = useNativeState(initialValue);
  const [width, setWidth] = useState<number>();
  return <View style={{ gap: spacing.sm }} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <Text style={{ fontSize: typography.sizes.caption, color: colors.textSecondary }}>{label}</Text>
    <Host matchContents={{ vertical: true }} colorScheme="light" seedColor={colors.primary} style={{ width: '100%' }}>
      <TextInput testID={testID} value={value} onChangeText={onChange} editable={!disabled} keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        selectTextOnFocus textStyle={{ fontSize: typography.sizes.h3, fontWeight: '600', color: colors.textPrimary }}
        style={{ width, height: controls.fieldHeight, paddingHorizontal: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight }} />
    </Host>
  </View>;
}

export function NativeAction({ label, onPress, disabled, testID, variant = 'filled' }: {
  label: string; onPress: () => void; disabled?: boolean; testID?: string; variant?: 'filled' | 'outlined' | 'text';
}) {
  const [width, setWidth] = useState<number>();
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <Host matchContents={{ vertical: true }} colorScheme="light" seedColor={colors.primary} style={{ width: '100%' }}>
      <Column style={{ width }}>
        <Button label={label} onPress={onPress} disabled={disabled} testID={testID} variant={variant} style={{ width, height: controls.actionHeight }} />
      </Column>
    </Host>
  </View>;
}
