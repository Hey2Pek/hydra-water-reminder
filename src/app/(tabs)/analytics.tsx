import { useTranslation } from "../../i18n";
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, PanResponder } from 'react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useGlassScrollPadding } from '../../components/ui/liquid-glass';
import { useAppStore } from '../../store/useAppStore';
import { useUnits } from '../../components/use-units';
import { recordedWaterMl } from '../../core/water-plan';
import { getLogicalDate } from '../../core/logical-date';
import { earliestWeekOffset, goalBarHeight, localHistoryDate, trackingStartDate } from '../../core/water-history';

const BAR_MAX_HEIGHT = 120;

export default function AnalyticsScreen() {
  const glassBottomPadding = useGlassScrollPadding();
  const { t } = useTranslation();
  const units = useUnits();
  const { history, consumed, dailyGoal, lastResetDate, trackingStartedDate } = useAppStore();
  const todayDate = getLogicalDate();
  const firstDate = trackingStartDate(history, lastResetDate, trackingStartedDate);

  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);

  const minWeekOffset = earliestWeekOffset(todayDate, firstDate);

  // Weekly data starting from Monday
  const weekData = useMemo(() => {
    const days = [t("Pzt"), t("Sal"), t("Çar"), t("Per"), t("Cum"), t("Cmt"), t("Paz")];
    const result = [];

    // Determine the base logical date for "today"
    const todayDateStr = todayDate;
    const baseDate = localHistoryDate(todayDateStr);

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
      let totalConsumed = records.reduce((sum, r) => sum + recordedWaterMl(r), 0);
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
        isBeforeTracking: dateStr < firstDate,
        dateStr: dateStr,
      });
    }

    return result;
  }, [t, history, consumed, dailyGoal, weekOffset, todayDate, firstDate]);

  // Weekly stats
  const weeklyStats = useMemo(() => {
    const elapsedDays = weekData.filter((day) => !day.isFuture && !day.isBeforeTracking);
    const total = elapsedDays.reduce((sum, d) => sum + d.consumed, 0);
    const avg = elapsedDays.length > 0 ? Math.round(total / elapsedDays.length) : 0;
    const daysOnTarget = elapsedDays.filter(
      (d) => d.goal > 0 && d.consumed >= d.goal
    ).length;
    return { total, avg, daysOnTarget, elapsedDays: elapsedDays.length };
  }, [weekData]);

  const dateRangeString = useMemo(() => {
    if (weekData.length === 0) return '';
    const monday = localHistoryDate(weekData[0].dateStr);
    const sunday = localHistoryDate(weekData[6].dateStr);
    
    const months = [t("Oca"), t("Şub"), t("Mar"), t("Nis"), t("May"), t("Haz"), t("Tem"), t("Ağu"), t("Eyl"), t("Eki"), t("Kas"), t("Ara")];
    
    const monDay = monday.getDate();
    const monMonth = months[monday.getMonth()];
    const sunDay = sunday.getDate();
    const sunMonth = months[sunday.getMonth()];
    
    if (monMonth === sunMonth) {
      return `${monDay} - ${sunDay} ${monMonth}`;
    } else {
      return `${monDay} ${monMonth} - ${sunDay} ${sunMonth}`;
    }
  }, [t, weekData]);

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
    [minWeekOffset, setWeekOffset, setSelectedDayIndex]
  );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, glassBottomPadding !== undefined && { paddingBottom: glassBottomPadding }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{t("Analiz")}</Text>
        <Text style={styles.scoreNote}>{t('Gün gün su tüketiminiz.')}</Text>
      </View>

      {/* Weekly Chart */}
      <View style={styles.chartSection}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.sectionLabel}>
              {weekOffset === 0 ? t("BU HAFTA") : weekOffset === -1 ? t("GEÇEN HAFTA") : t("{0} HAFTA ÖNCE", { 0: Math.abs(weekOffset) })}
            </Text>
            <Text style={styles.dateRangeText}>{dateRangeString}</Text>
          </View>
          <View style={styles.weekNavigation}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('Önceki hafta')}
              accessibilityState={{ disabled: weekOffset <= minWeekOffset }} disabled={weekOffset <= minWeekOffset}
              onPress={() => { setWeekOffset(offset => Math.max(minWeekOffset, offset - 1)); setSelectedDayIndex(null); }}
              style={[styles.weekButton, weekOffset <= minWeekOffset && styles.weekButtonDisabled]}>
              <Text style={styles.weekButtonText}>‹</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t('Sonraki hafta')}
              accessibilityState={{ disabled: weekOffset >= 0 }} disabled={weekOffset >= 0}
              onPress={() => { setWeekOffset(offset => Math.min(0, offset + 1)); setSelectedDayIndex(null); }}
              style={[styles.weekButton, weekOffset >= 0 && styles.weekButtonDisabled]}>
              <Text style={styles.weekButtonText}>›</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.chart} {...panResponder.panHandlers}>
          <View style={styles.barsArea}>
            {/* Universal Goal Line */}

            
            {weekData.map((day, i) => {
              const barHeight = day.isFuture || day.isBeforeTracking ? 0
                : goalBarHeight(day.consumed, day.goal, BAR_MAX_HEIGHT);
              const hitGoal = day.goal > 0 && day.consumed >= day.goal;

              return (
                <Pressable 
                  key={i} 
                  style={styles.barColumn}
                  accessibilityRole="button"
                  accessibilityLabel={`${day.day}: ${units.waterText(day.consumed)} / ${units.waterText(day.goal)}`}
                  disabled={day.isFuture || day.isBeforeTracking}
                  onPress={() => setSelectedDayIndex(selectedDayIndex === i ? null : i)}
                >
                  <View style={styles.barWrapper}>
                    {selectedDayIndex === i && (
                      <View style={styles.tooltip}>
                        <Text style={styles.tooltipText}>{day.goal > 0 ? `${units.waterNumber(day.consumed)} / ${units.waterText(day.goal)}` : units.waterText(day.consumed)}</Text>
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
                {t(day.day)}
              </Text>
            ))}
          </View>
        </View>
      </View>

      {/* Weekly Stats */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {units.water === 'ml' ? (weeklyStats.total / 1000).toFixed(1) + ' L' : units.waterText(weeklyStats.total)}
          </Text>
          <Text style={styles.statLabel}>{t("Bu haftaki toplam")}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{units.waterText(weeklyStats.avg)}</Text>
          <Text style={styles.statLabel}>{t("Günlük ortalama")}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {weeklyStats.daysOnTarget}/{weeklyStats.elapsedDays}
          </Text>
          <Text style={styles.statLabel}>{t("Hedefe ulaşılan gün")}</Text>
        </View>
      </View>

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
  weekNavigation: { flexDirection: 'row', gap: spacing.xs },
  weekButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.surface },
  weekButtonDisabled: { opacity: 0.3 },
  weekButtonText: { color: colors.primary, fontSize: 28 },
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
