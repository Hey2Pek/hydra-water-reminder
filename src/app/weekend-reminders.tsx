import React from 'react';
import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { WeekendReminderEditor } from '../components/weekend-reminder-editor';
import { spacing } from '../design-system/theme/spacing';

export default function WeekendRemindersScreen() {
  const router = useRouter();
  return <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xlPlus }}>
    <WeekendReminderEditor onSaved={() => router.back()} />
  </ScrollView>;
}
