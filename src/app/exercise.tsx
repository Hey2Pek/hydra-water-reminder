import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { ExerciseEntryForm } from '../components/exercise-entry-form';
import { spacing } from '../design-system/theme/spacing';
import { colors } from '../design-system/theme/colors';
export default function ExerciseScreen() {
  const router = useRouter();
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ flexGrow: 1, backgroundColor: colors.surface, padding: spacing.lg, paddingBottom: spacing.xlPlus }}>
    <ExerciseEntryForm onSaved={() => router.back()} />
  </ScrollView>;
}
