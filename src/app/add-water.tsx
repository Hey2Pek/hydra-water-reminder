import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import { WaterEntryForm } from '../components/water-entry-form';
import { ExerciseEntryForm } from '../components/exercise-entry-form';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';

export default function AddEntryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [mode, setMode] = useState(0);
  const close = () => {
    if (router.canGoBack && !router.canGoBack()) router.replace('/(tabs)');
    else router.back();
  };
  return <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ flexGrow: 1, backgroundColor: colors.surface, padding: spacing.lg, paddingBottom: spacing.xlPlus, gap: spacing.lg }}>
    <View testID="entry-type" style={{ flexDirection: 'row', backgroundColor: colors.background, borderRadius: 14, padding: 4 }}>
      {[t('Su'), '🏃 ' + t('Egzersiz')].map((label, index) => <TouchableOpacity key={index}
        testID={'entry-type-' + index} accessibilityRole="tab" accessibilityState={{ selected: mode === index }}
        onPress={() => { Keyboard.dismiss(); setMode(index); }}
        style={{ flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12,
          backgroundColor: mode === index ? colors.surface : 'transparent' }}>
        <Text style={{ color: mode === index ? colors.textPrimary : colors.textTertiary, fontWeight: mode === index ? '600' : '400' }}>{label}</Text>
      </TouchableOpacity>)}
    </View>
    <View testID="water-entry-panel" style={{ display: mode === 0 ? 'flex' : 'none' }}>
      <WaterEntryForm onSaved={close} />
    </View>
    <View testID="exercise-entry-panel" style={{ display: mode === 1 ? 'flex' : 'none' }}>
      <ExerciseEntryForm onSaved={close} />
    </View>
  </ScrollView>;
}
