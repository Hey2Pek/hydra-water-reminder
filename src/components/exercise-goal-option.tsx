import React from 'react';
import { Host, Checkbox } from '@expo/ui';
import { View } from 'react-native';
import { colors } from '../design-system/theme/colors';

export function ExerciseGoalOption({ label, value, onValueChange, disabled }: {
  label: string; value: boolean; onValueChange: (value: boolean) => void; disabled: boolean;
}) {
  return <View style={{ width: '100%', minHeight: 48, justifyContent: 'center' }}>
    <Host matchContents={{ vertical: true }} colorScheme="light" seedColor={colors.primary} style={{ width: '100%' }}>
      <Checkbox label={label} value={value} onValueChange={onValueChange} disabled={disabled} testID="exercise-goal-addition" />
    </Host>
  </View>;
}
