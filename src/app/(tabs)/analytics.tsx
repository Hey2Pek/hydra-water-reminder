import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, Pressable } from 'react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import { HydrationEngine } from '../../core/ai/hydrationEngine';

const { width } = Dimensions.get('window');
const BAR_MAX_HEIGHT = 120;

export default function AnalyticsScreen() {
  const { history, consumed, dailyGoal, baseGoal, todayBeverageLogs, todayExerciseLogs } = useAppStore();

  const consistencyScore = useMemo(() => {
    const allDays = [...history, { consumed, goal: dailyGoal }];
    return HydrationEngine.calculateConsistencyScore(allDays);
  }, [history, consumed, dailyGoal]);

  // Last 7 days data for chart
  const weekData = useMemo(() => {
    const days = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const result = [];

    // Determine the base logical date for "today"
    const baseDate = new Date();
    if (baseDate.getHours() < 4) {
      baseDate.setDate(baseDate.getDate() - 1);
    }

    for (let i = 6; i >= 0; i--) {
      const date = new Date(baseDate);
      date.setDate(date.getDate() - i);
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const dayName = days[date.getDay()];

      const records = history.filter((h) => h.date === dateStr);
      // Sum up in case there are multiple records for the same day
      const totalConsumed = records.reduce((sum, r) => sum + r.consumed, 0);
      const lastGoal = records.length > 0 ? records[records.length - 1].goal : dailyGoal;

      result.push({
        day: dayName,
        consumed: i === 0 ? consumed : totalConsumed,
        goal: i === 0 ? dailyGoal : lastGoal,
        isToday: i === 0,
      });
    }

    return result;
  }, [history, consumed, dailyGoal]);

  const maxConsumption = Math.max(...weekData.map((d) => d.goal), 1);

  // Weekly stats
  const weeklyStats = useMemo(() => {
    const total = weekData.reduce((sum, d) => sum + d.consumed, 0);
    const avg = Math.round(total / weekData.length);
    const daysOnTarget = weekData.filter(
      (d) => d.consumed >= d.goal * 0.8
    ).length;
    return { total, avg, daysOnTarget };
  }, [weekData]);

  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Analiz</Text>
      </View>

      {/* Consistency Score Card */}
      <View style={styles.scoreCard}>
        <Text style={styles.scoreLabel}>DÜZEN SKORU</Text>
        <View style={styles.scoreRow}>
          <Text style={styles.scoreValue}>{consistencyScore}</Text>
          <Text style={styles.scoreMax}>/ 100</Text>
        </View>
        <Text style={styles.scoreNote}>
          {consistencyScore >= 80
            ? 'Mükemmel düzenlilik. Vücudunuz size teşekkür ediyor.'
            : consistencyScore >= 50
            ? 'Güzel ilerleme. Biraz daha düzenlilik fark yaratacaktır.'
            : 'Birlikte daha iyi bir uyum yakalayabiliriz.'}
        </Text>

        {/* Score bar */}
        <View style={styles.scoreBar}>
          <View
            style={[
              styles.scoreBarFill,
              { width: `${consistencyScore}%` },
              consistencyScore >= 80 && { backgroundColor: colors.success },
              consistencyScore >= 50 && consistencyScore < 80 && { backgroundColor: colors.warning },
              consistencyScore < 50 && { backgroundColor: colors.error },
            ]}
          />
        </View>
      </View>

      {/* Weekly Chart */}
      <View style={styles.chartSection}>
        <Text style={styles.sectionLabel}>BU HAFTA</Text>
        <View style={styles.chart}>
          {weekData.map((day, i) => {
            const barHeight = Math.max(
              (day.consumed / maxConsumption) * BAR_MAX_HEIGHT,
              4
            );
            const goalHeight = (day.goal / maxConsumption) * BAR_MAX_HEIGHT;
            const hitGoal = day.consumed >= day.goal * 0.8;

            return (
              <Pressable 
                key={i} 
                style={styles.barColumn}
                onPress={() => setSelectedDayIndex(selectedDayIndex === i ? null : i)}
              >
                <View style={styles.barWrapper}>
                  {selectedDayIndex === i && (
                    <View style={styles.tooltip}>
                      <Text style={styles.tooltipText}>{day.consumed}ml</Text>
                      <View style={styles.tooltipArrow} />
                    </View>
                  )}
                  {/* Goal line */}
                  <View
                    style={[
                      styles.goalLine,
                      { bottom: goalHeight },
                    ]}
                  />
                  {/* Bar */}
                  <View
                    style={[
                      styles.bar,
                      { height: barHeight },
                       hitGoal && styles.barSuccess,
                      day.isToday && styles.barToday,
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.barLabel,
                    day.isToday && styles.barLabelToday,
                  ]}
                >
                  {day.day}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Weekly Stats */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {(weeklyStats.total / 1000).toFixed(1)}L
          </Text>
          <Text style={styles.statLabel}>Bu haftaki toplam</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{weeklyStats.avg} ml</Text>
          <Text style={styles.statLabel}>Günlük ortalama</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{weeklyStats.daysOnTarget}/7</Text>
          <Text style={styles.statLabel}>Hedefe ulaşılan gün</Text>
        </View>
      </View>

      {/* Tips */}
      <View style={styles.tipCard}>
        <Text style={styles.tipTitle}>💡 Öneri</Text>
        <Text style={styles.tipText}>
          {weeklyStats.avg > dailyGoal * 0.8
            ? 'Ortalama su tüketiminiz oldukça sağlıklı. Optimal hidrasyon için bu düzeni korumaya devam edin.'
            : 'Uyandıktan hemen sonra bir bardak su içmeyi deneyin — bu metabolizmanızı hızlandırmaya yardımcı olur.'}
        </Text>
      </View>

      {/* Today's Dynamic Goal Breakdown */}
      {(todayBeverageLogs.length > 0 || todayExerciseLogs.length > 0) && (
        <View style={styles.breakdownCard}>
          <Text style={styles.breakdownTitle}>📊 BUGÜNKÜ HEDEF DETAYI</Text>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Baz Hedef</Text>
            <Text style={styles.breakdownValue}>{baseGoal} ml</Text>
          </View>
          {todayBeverageLogs.map((log) => (
            <View key={log.id} style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>{log.emoji} {log.beverageName}{log.quantity > 1 ? ` ×${log.quantity}` : ''}</Text>
              <Text style={styles.breakdownValuePositive}>+{log.waterCompensation} ml</Text>
            </View>
          ))}
          {todayExerciseLogs.map((log) => (
            <View key={log.id} style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>{log.emoji} {log.exerciseName} ({log.durationMinutes}dk)</Text>
              <Text style={styles.breakdownValuePositive}>+{log.waterCompensation} ml</Text>
            </View>
          ))}
          <View style={[styles.breakdownRow, styles.breakdownTotal]}>
            <Text style={styles.breakdownLabelBold}>Toplam Hedef</Text>
            <Text style={styles.breakdownValueBold}>{dailyGoal} ml</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: 64,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h1,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -0.5,
  },

  // ── Score Card ──
  scoreCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  scoreLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.md,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  scoreValue: {
    fontFamily: typography.family.heading,
    fontSize: 48,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -2,
  },
  scoreMax: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textTertiary,
  },
  scoreNote: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  scoreBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceHighlight,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.primary,
  },

  // ── Chart ──
  chartSection: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.lg,
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: BAR_MAX_HEIGHT + 30,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
  },
  barWrapper: {
    width: '100%',
    height: BAR_MAX_HEIGHT,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: 20,
    borderRadius: 6,
    backgroundColor: colors.surfaceHighlight,
  },
  barSuccess: {
    backgroundColor: colors.primary,
    opacity: 0.7,
  },
  barToday: {
    backgroundColor: colors.primary,
    opacity: 1,
  },
  goalLine: {
    position: 'absolute',
    left: 4,
    right: 4,
    height: 1,
    backgroundColor: colors.textTertiary,
    opacity: 0.3,
  },
  barLabel: {
    fontFamily: typography.family.primary,
    fontSize: 10,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  barLabelToday: {
    color: colors.primary,
    fontWeight: typography.weights.semiBold as any,
  },
  tooltip: {
    position: 'absolute',
    top: -35,
    backgroundColor: colors.textPrimary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
    zIndex: 10,
    minWidth: 45,
  },
  tooltipText: {
    color: colors.surface,
    fontFamily: typography.family.primary,
    fontSize: 10,
    fontWeight: typography.weights.semiBold as any,
  },
  tooltipArrow: {
    position: 'absolute',
    bottom: -4,
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderTopWidth: 4,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.textPrimary,
  },

  // ── Stats Grid ──
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: typography.family.primary,
    fontSize: 10,
    color: colors.textTertiary,
    textAlign: 'center',
  },

  // ── Tip ──
  tipCard: {
    backgroundColor: colors.secondaryMuted,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(177, 224, 217, 0.1)',
    padding: spacing.lg,
  },
  tipTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.secondary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.sm,
  },
  tipText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // ── Breakdown Card ──
  breakdownCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.xl,
  },
  breakdownTitle: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.md,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  breakdownTotal: {
    borderBottomWidth: 0,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 2,
    borderTopColor: colors.primary,
  },
  breakdownLabel: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
  },
  breakdownLabelBold: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
  },
  breakdownValue: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.caption,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
  },
  breakdownValuePositive: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.caption,
    color: colors.secondary,
    fontWeight: typography.weights.semiBold as any,
  },
  breakdownValueBold: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.primary,
    fontWeight: typography.weights.bold as any,
  },
});
