import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../design-system/theme/colors';
import { useTranslation } from '../../i18n';

export default function OnboardingLayout() {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    ><Stack.Screen name="units" options={{ headerShown: true, title: t('Birimler ve saat'), headerBackButtonDisplayMode: 'minimal', headerStyle: { backgroundColor: colors.background } }} /></Stack>
    </SafeAreaView>
  );
}
