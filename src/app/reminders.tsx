import { spacing } from '../design-system/theme/spacing';
import React from 'react';
import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { ReminderEditor } from '../components/reminder-editor';
export default function RemindersScreen() {
  const router = useRouter();
  return <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xlPlus }}>
    <ReminderEditor onSaved={() => router.back()} />
  </ScrollView>;
}
