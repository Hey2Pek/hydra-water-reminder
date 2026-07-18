import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, PanResponder } from 'react-native';
import { Lightbulb } from 'phosphor-react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import { HydrationEngine } from '../../core/ai/hydrationEngine';

const BAR_MAX_HEIGHT = 120;

export default function AnalyticsScreen() {
  const { history, consumed, dailyGoal, baseGoal, todayBeverageLogs, todayExerciseLogs } = useAppStore();

  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);

  const minWeekOffset = useMemo(() => {
    if (history.length === 0) return 0;
    let minTimestamp = Number.POSITIVE_INFINITY;
    for (const record of history) {
      const recordDate = new Date(record.date);
      if (recordDate.getTime() < minTimestamp) {
        minTimestamp = recordDate.getTime();
      }
    }
    
    const baseDate = new Date();
    if (baseDate.getHours() < 4) {
      baseDate.setDate(baseDate.getDate() - 1);
    }
    const dayOfWeek = baseDate.getDay();
    const distFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const currentMonday = new Date(baseDate);
    currentMonday.setDate(baseDate.getDate() - distFromMonday);
    currentMonday.setHours(0,0,0,0);
    
    const earliestDate = new Date(minTimestamp);
    let eDay = earliestDate.getDay();
    let eDist = eDay === 0 ? 6 : eDay - 1;
    earliestDate.setDate(earliestDate.getDate() - eDist);
    earliestDate.setHours(0,0,0,0);
    
    const diffTime = currentMonday.getTime() - earliestDate.getTime();
    if (diffTime <= 0) return 0;
    
    return -Math.round(diffTime / (7 * 24 * 60 * 60 * 1000));
  }, [history]);

  // Weekly data starting from Monday
  const weekData = useMemo(() => {
    const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    const result = [];

    // Determine the base logical date for "today"
    const baseDate = new Date();
    if (baseDate.getHours() < 4) {
      baseDate.setDate(baseDate.getDate() - 1);
    }
    
    const todayDateStr = (() => {
      const y = baseDate.getFullYear();
      const m = String(baseDate.getMonth() + 1).padStart(2, '0');
      const d = String(baseDate.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    })();

    let dayOfWeek = baseDate.getDay();
    let distFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    const startDate = new Date(baseDate);
    startDate.setDate(baseDate.getDate() - distFromMonday + (weekOffset * 7));

    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;

      const records = history.filter((h) => h.date === dateStr);
      let totalConsumed = records.reduce((sum, r) => sum + r.consumed, 0);
      let lastGoal = records.length > 0 ? records[records.length - 1].goal : dailyGoal;

      const isToday = dateStr === todayDateStr;
      
      if (isToday) {
        totalConsumed = consumed;
        lastGoal = dailyGoal;
      }

      result.push({
        day: days[i],
        consumed: totalConsumed,
        goal: lastGoal,
        isToday: isToday,
        isFuture: dateStr > todayDateStr,
        dateStr: dateStr,
      });
    }

    return result;
  }, [history, consumed, dailyGoal, weekOffset]);

  const consistencyScore = useMemo(() => {
    return HydrationEngine.calculateConsistencyScore(
      weekData.filter((day) => !day.isFuture)
    );
  }, [weekData]);

  // Weekly stats
  const weeklyStats = useMemo(() => {
    const elapsedDays = weekData.filter((day) => !day.isFuture);
    const total = elapsedDays.reduce((sum, d) => sum + d.consumed, 0);
    const avg = elapsedDays.length > 0 ? Math.round(total / elapsedDays.length) : 0;
    const daysOnTarget = elapsedDays.filter(
      (d) => d.consumed >= d.goal
    ).length;
    return { total, avg, daysOnTarget, elapsedDays: elapsedDays.length };
  }, [weekData]);

  const dateRangeString = useMemo(() => {
    if (weekData.length === 0) return '';
    const monday = new Date(weekData[0].dateStr);
    const sunday = new Date(weekData[6].dateStr);
    
    const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    
    const monDay = monday.getDate();
    const monMonth = months[monday.getMonth()];
    const sunDay = sunday.getDate();
    const sunMonth = months[sunday.getMonth()];
    
    if (monMonth === sunMonth) {
      return `${monDay} - ${sunDay} ${monMonth}`;
    } else {
      return `${monDay} ${monMonth} - ${sunDay} ${sunMonth}`;
    }
  }, [weekData]);

  const panResponder = useMemo(() => 
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && Math.abs(gestureState.dx) > 10;
      },
      onPanResponderRelease: (e, gestureState) => {
        const { dx } = gestureState;
        if (dx > 50) {
          setWeekOffset(o => (o > minWeekOffset ? o - 1 : o));
          setSelectedDayIndex(null);
        } else if (dx < -50) {
          setWeekOffset(o => (o < 0 ? o + 1 : o));
          setSelectedDayIndex(null);
        }
      }
    }),
    [minWeekOffset]
  );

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
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.sectionLabel}>
              {weekOffset === 0 ? 'BU HAFTA' : weekOffset === -1 ? 'GEÇEN HAFTA' : `${Math.abs(weekOffset)} HAFTA ÖNCE`}
            </Text>
            <Text style={styles.dateRangeText}>{dateRangeString}</Text>
          </View>
        </View>
        <View style={styles.chart} {...panResponder.panHandlers}>
          <View style={styles.barsArea}>
            {/* Universal Goal Line */}
            <View style={styles.universalGoalLine} />
            
            {weekData.map((day, i) => {
              const barHeight = day.isFuture
                ? 0
                : Math.min(
                    Math.max((day.consumed / day.goal) * BAR_MAX_HEIGHT, 4),
                    BAR_MAX_HEIGHT
                  );
              const hitGoal = day.consumed >= day.goal;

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
                </Pressable>
              );
            })}
          </View>
          <View style={styles.labelsArea}>
            {weekData.map((day, i) => (
              <Text
                key={i}
                style={[
                  styles.barLabel,
                  day.isToday && styles.barLabelToday,
                ]}
              >
                {day.day}
              </Text>
            ))}
          </View>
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
          <Text style={styles.statValue}>
            {weeklyStats.daysOnTarget}/{weeklyStats.elapsedDays}
          </Text>
          <Text style={styles.statLabel}>Hedefe ulaşılan gün</Text>
        </View>
      </View>

      {/* Tips */}
      <View style={styles.tipCard}>
        <View style={styles.tipHeader}>
          <Lightbulb size={32} color={colors.secondary} weight="fill" />
          <Text style={styles.tipTitle}>Öneri</Text>
        </View>
        <Text style={styles.tipText}>
          {weeklyStats.avg >= dailyGoal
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
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
  },
  dateRangeText: {
    fontFamily: typography.family.primary,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  chart: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  barsArea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: BAR_MAX_HEIGHT,
    marginBottom: spacing.xs,
  },
  labelsArea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  universalGoalLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.textTertiary,
    opacity: 0.3,
  },
  barLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: typography.family.primary,
    fontSize: 10,
    color: colors.textTertiary,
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
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  tipTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.secondary,
    fontWeight: typography.weights.semiBold as any,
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
