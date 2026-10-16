import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { ExerciseEntryForm } from '../components/exercise-entry-form';
import { spacing } from '../design-system/theme/spacing';
export default function ExerciseScreen() {
  const router = useRouter();
  return <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xlPlus }}>
    <ExerciseEntryForm onSaved={() => router.back()} />
  </ScrollView>;
}
