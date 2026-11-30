import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { UnitPreferencesEditor } from '../components/unit-preferences-editor';
import { spacing } from '../design-system/theme/spacing';
export default function UnitsScreen() {
  const router = useRouter();
  return <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
    <UnitPreferencesEditor onSaved={() => router.back()} />
  </ScrollView>;
}
