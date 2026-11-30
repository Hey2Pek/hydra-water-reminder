import { glassLayout, radius, spacing } from '../../design-system/theme/spacing';
import { controls } from '../../design-system/theme/controls';
import { typography } from '../../design-system/theme/typography';
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, useWindowDimensions, Alert, AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Drop, FireSimple } from 'phosphor-react-native';
import { useTranslation } from '../../i18n';
import { useUnits } from '../../components/use-units';
import { useAppStore } from '../../store/useAppStore';
import { waterProgress } from '../../core/water-plan';
import { exerciseWaterAdvice } from '../../core/exercise-water-advice';
import { weatherAdvice } from '../../core/weather/weather-advice';
import { WeatherAttribution } from '../../components/weather-attribution';
import { LiquidProgress } from '../../components/ui/LiquidProgress';
import { useGlassScrollPadding } from '../../components/ui/liquid-glass';
import { colors } from '../../design-system/theme/colors';
import { createDailyWaterSchedule } from '../../core/daily-water-schedule';
import { DailyWaterPlan } from '../../components/daily-water-plan';
import { HydraLogo } from '../../components/hydra-logo';
import { waterAppearances } from '../../design-system/theme/water-appearances';

export default function DashboardScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const bottom = useGlassScrollPadding();
  const state = useAppStore();
  const units = useUnits();
  const appearance = waterAppearances[state.waterCollection.selected];
  const { consumed, dailyGoal, baseGoal, todayLogs, todayExerciseLogs, removeWater, removeExercise, currentStreak,
    weatherTemp, weatherHumidity, weatherApparentTemp, weatherUpdatedAt, locationMode } = state;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    const sub = AppState.addEventListener('change', state => { if (state === 'active') setNow(Date.now()); });
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  const progress = waterProgress(consumed, dailyGoal);
  const waterPlan = createDailyWaterSchedule(state, new Date(now));
  const reached = dailyGoal > 0 && consumed >= dailyGoal;
  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? 'Günaydın!' : hour < 18 ? 'İyi günler!' : 'İyi akşamlar!';
  const ringSize = Math.min(width - spacing.xxl * 2, controls.ringMaxSize);
  const weather = weatherAdvice(locationMode === 'off' ? null : weatherTemp, weatherHumidity, weatherApparentTemp, weatherUpdatedAt, now);
  const lastExercise = todayExerciseLogs.at(-1);
  const entries = [...todayLogs.map(log => ({ ...log, type: 'water' as const })),
    ...todayExerciseLogs.map(log => ({ ...log, type: 'exercise' as const }))].sort((a,b) => b.timestamp - a.timestamp);
  const deleteEntry = (id: string, type: 'water' | 'exercise') => Alert.alert(t('Kaydı sil?'), '', [
    { text: t('İptal'), style: 'cancel' }, { text: t('Sil'), style: 'destructive', onPress: () => type === 'water' ? removeWater(id) : removeExercise(id) },
  ]);
  return <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}><ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentInsetAdjustmentBehavior="never"
    contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: bottom ?? glassLayout.tabHeight + spacing.xxl, gap: spacing.lg }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm }}>
      <View style={{ flex: 1, gap: spacing.sm }}>
        <Text style={{ fontSize: typography.sizes.h1, fontWeight: '700', color: colors.textPrimary }}>{t(greeting)}</Text>
        <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.body }}>{t(reached ? 'Bugünkü su hedefinize ulaştınız.' : 'Her yudum bir adım.')}</Text>
      </View>
      <HydraLogo size={32} />
    </View>
    <View style={{ alignItems: 'center', gap: spacing.mdPlus, paddingVertical: spacing.smPlus }}>
      <View style={{ width: ringSize, height: ringSize, alignItems: 'center', justifyContent: 'center' }}>
        <LiquidProgress size={ringSize} progress={progress / 100} colors={[...appearance.water]} waveHeight={appearance.wave} />
        <View pointerEvents="box-none" style={{ position: 'absolute', alignItems: 'center', gap: spacing.xs }}>
          <Text selectable numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={{ maxWidth: ringSize - spacing.xl, color: colors.textPrimary, fontSize: typography.sizes.progressValue, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{units.waterNumber(consumed)}</Text>
          <Text style={{ color: colors.textPrimary, fontSize: typography.sizes.body }}>{units.waterUnit}</Text>
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={t('Su hedefini düzenle')} onPress={() => router.push('/water-goal')} hitSlop={spacing.smPlus} style={{ paddingVertical: spacing.xs }}>
        <Text style={{ color: colors.textSecondary, fontSize: typography.sizes.caption }}>{dailyGoal > 0 ? '/ ' + units.waterText(dailyGoal) : t('Hedefsiz takip')}{dailyGoal > baseGoal ? ' · ' + t('+{0} egzersiz', { 0: units.waterText(dailyGoal - baseGoal) }) : ''}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-around', gap: spacing.smPlus }}>
        {dailyGoal > 0 && <><View style={{ alignItems: 'center', gap: spacing.xs }}><Text style={{ fontSize: typography.sizes.h2, fontWeight: '600', color: colors.textPrimary }}>{Math.round(progress)}%</Text><Text style={{ color: colors.textSecondary }}>{t('tamamlandı')}</Text></View>
          <View style={{ alignItems: 'center', gap: spacing.xs }}><Text style={{ fontSize: typography.sizes.h2, fontWeight: '600', color: colors.textPrimary }}>{units.waterNumber(Math.max(0, dailyGoal - consumed))}</Text><Text style={{ color: colors.textSecondary }}>{t('{0} kaldı', { 0: units.waterUnit })}</Text></View></>}
        <View style={{ alignItems: 'center', gap: spacing.xs }}><Text style={{ fontSize: typography.sizes.h2, fontWeight: '600', color: colors.textPrimary }}>{todayLogs.length}</Text><Text style={{ color: colors.textSecondary }}>{t('kayıt')}</Text></View>
      </View>
    </View>
    <View style={{ flexDirection: 'row', gap: spacing.smPlus }}>
      <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/streak')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.smPlus }}>
        <FireSimple size={22} color={colors.primary} /><Text style={{ color: colors.textPrimary }}>{t('{0} günlük seri', { 0: currentStreak })}</Text>
      </Pressable>
    </View>
    {(weather === 'hot' || weather === 'hot-humid') && <View>
      <Text style={{ color: colors.warning, lineHeight: 21 }}>{t('Hava sıcak. Serinleme molası verin, suyunuzu yanınıza alın.')}</Text>
      <WeatherAttribution />
    </View>}
    {lastExercise && <View style={{ borderRadius: radius.card, padding: spacing.md, backgroundColor: colors.primaryMuted, gap: spacing.sm }}>
      <Text style={{ fontWeight: '600', color: colors.primary }}>{t('Egzersiz sonrası')}</Text>
      <Text style={{ color: colors.textSecondary, lineHeight: 21 }}>{t(exerciseWaterAdvice({ durationMinutes: lastExercise.durationMinutes, intensity: lastExercise.intensity,
        temperature: locationMode === 'off' ? null : weatherTemp, humidity: weatherHumidity, apparentTemperature: weatherApparentTemp, weatherUpdatedAt, now }))}</Text>
    </View>}
    {dailyGoal > 0 && <DailyWaterPlan plan={waterPlan} remindersPaused={!state.notificationsEnabled || state.focusModeEnabled} />}
    <View style={{ gap: spacing.smPlus }}>
      <Text style={{ fontSize: typography.sizes.h3, fontWeight: '600', color: colors.textPrimary }}>{t('Bugünkü kayıtlar')}</Text>
      {entries.length === 0 && <Text style={{ color: colors.textSecondary }}>{t('İlk su kaydınızı ekleyin.')}</Text>}
      {entries.map(item => <Pressable key={item.id} accessibilityRole="button"
        accessibilityLabel={item.type === 'water' ? t('{0} su kaydı, silmek için dokunun', { 0: units.waterText(item.amount) }) : t('{0} egzersiz kaydı, silmek için dokunun', { 0: t(item.exerciseName) })}
        onPress={() => deleteEntry(item.id, item.type)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        {item.type === 'water' ? <Drop size={22} color={colors.primary} /> : <Text>{item.emoji}</Text>}
        <Text style={{ color: colors.textSecondary }}>{units.dateTime(item.timestamp)}</Text>
        <Text selectable style={{ flex: 1, color: colors.textPrimary, fontSize: typography.sizes.body }}>{item.type === 'water' ? t('{0} su', { 0: units.waterText(item.amount) }) : t('{0} · {1} dk', { 0: t(item.exerciseName), 1: item.durationMinutes })}{item.type === 'exercise' && item.waterGoalAdditionVersion === 1 && (item.waterGoalAdditionMl ?? 0) > 0 ? ' · ' + t('hedefe +{0}', { 0: units.waterText(item.waterGoalAdditionMl ?? 0) }) : ''}</Text>
      </Pressable>)}
    </View>
  </ScrollView></SafeAreaView>;
}
