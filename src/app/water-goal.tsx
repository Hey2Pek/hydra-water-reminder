import { spacing } from '../design-system/theme/spacing';
import React from 'react';
import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { WaterGoalEditor } from '../components/water-goal-editor';
export default function WaterGoalScreen() {
  const router = useRouter();
  return <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xlPlus }}>
    <WaterGoalEditor onSaved={() => router.back()} />
  </ScrollView>;
}
