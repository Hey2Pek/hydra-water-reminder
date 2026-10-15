import { t, useTranslation } from "../../i18n";
import React, { useMemo, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Animated, PanResponder,
} from 'react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { planProgress } from '../../core/fluid-plan';
import { useGlassScrollPadding } from '../../components/ui/liquid-glass';
import { useAppStore, getLogicalDate } from '../../store/useAppStore';
import { Medal, Trophy, ChartPieSlice, Target } from 'phosphor-react-native';

// ─── Motivational messages based on streak ───────────────────
function getMotivation(_streak: number): { icon: React.ReactNode; title: string; subtitle: string } {
  return { icon: <Target size={32} color={colors.primary} weight="fill" />,
    title: t('Plan serisi'), subtitle: t('Plan yüzdesi ve seri yalnızca kayıtları gösterir; sağlıklı içecek seçimi veya gerçek hidrasyon göstergesi değildir.') };
}

// ─── Day names ───────────────────────────────────────────────
const DAY_NAMES_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export default function StreakScreen() {
  const glassBottomPadding = useGlassScrollPadding();
  const { t } = useTranslation();
  const {
    currentStreak, longestStreak, todayGoalMet,
    history, consumed, dailyGoal,
  } = useAppStore();

  // Fire pulse animation
  const [pulseAnim] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (currentStreak > 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.12,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [currentStreak, pulseAnim]);

  const motivation = getMotivation(currentStreak);

  const [weekOffset, setWeekOffset] = useState(0);

  const minWeekOffset = useMemo(() => {
    if (history.length === 0) return 0;
    let minTimestamp = Number.POSITIVE_INFINITY;
    for (const record of history) {
      const recordDate = new Date(record.date);
      if (recordDate.getTime() < minTimestamp) {
        minTimestamp = recordDate.getTime();
      }
    }
    
    const baseDate = new Date(getLogicalDate() + 'T12:00:00');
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

  // Current Week Data (Mon - Sun)
  const last7Days = useMemo(() => {
    const days: {
      dayName: string;
      date: string;
      met: boolean | null | undefined; // null = today, undefined = future
    }[] = [];

    // Logical date: saat 04:00'a kadar önceki gün sayılır
    const todayStr = getLogicalDate();
    
    // Find Monday of this week
    const baseDate = new Date(todayStr + 'T12:00:00'); // UTC sorunlarını önlemek için 12:00
    let dayOfWeek = baseDate.getDay();
    let distFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const currentMonday = new Date(baseDate);
    currentMonday.setDate(baseDate.getDate() - distFromMonday + (weekOffset * 7));

    for (let i = 0; i < 7; i++) {
      const d = new Date(currentMonday);
      d.setDate(currentMonday.getDate() + i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      
      const isToday = dateStr === todayStr;
      const isFuture = dateStr > todayStr;

      if (isToday) {
        days.push({
          dayName: DAY_NAMES_SHORT[i],
          date: dateStr,
          met: todayGoalMet ? true : null,
        });
      } else if (isFuture) {
        days.push({
          dayName: DAY_NAMES_SHORT[i],
          date: dateStr,
          met: undefined,
        });
      } else {
        const record = history.find((h) => h.date === dateStr);
        const met = record ? record.goal > 0 && record.consumed >= record.goal : false;
        days.push({
          dayName: DAY_NAMES_SHORT[i],
          date: dateStr,
          met,
        });
      }
    }

    return days;
  }, [history, todayGoalMet, weekOffset]);

  const weekDateRange = useMemo(() => {
    if (last7Days.length === 0) return '';
    const monday = new Date(last7Days[0].date);
    const sunday = new Date(last7Days[6].date);
    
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
  }, [t, last7Days]);

  const panResponder = useMemo(() => 
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && Math.abs(gestureState.dx) > 10;
      },
      onPanResponderRelease: (e, gestureState) => {
        const { dx } = gestureState;
        if (dx > 50) {
          setWeekOffset(o => (o > minWeekOffset ? o - 1 : o));
        } else if (dx < -50) {
          setWeekOffset(o => (o < 0 ? o + 1 : o));
        }
      }
    }),
    [minWeekOffset]
  );

  // Today's progress percentage
  const todayProgress = planProgress(consumed, dailyGoal);

  return (
    <View style={styles.wrapper}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.container, glassBottomPadding !== undefined && { paddingBottom: glassBottomPadding }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t("Plan serisi")}</Text>
          <Text style={styles.headerSubtitle}>
            {t('Bu seri kayıtlı sıvı planını gösterir, sağlıklı bir gün veya sade su hedefi anlamına gelmez. Daha fazla içmek için kendinizi zorlamayın.')}</Text>
        </View>

        {/* Hero: Big streak number with fire */}
        <View style={styles.heroSection}>
          <Animated.View style={[styles.fireContainer, { transform: [{ scale: pulseAnim }] }]}>
            <Text style={styles.fireEmoji}>
              {currentStreak > 0 ? '🔥' : '❄️'}
            </Text>
          </Animated.View>
          <Text style={styles.streakNumber}>{currentStreak}</Text>
          <Text style={styles.streakLabel}>
            {t('günlük seri')}
          </Text>
        </View>

        {/* Streak Stats */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <View style={styles.statIconBox}>
              <Medal size={32} color="#3B82F6" weight="fill" />
            </View>
            <Text style={styles.statValue}>{currentStreak}</Text>
            <Text style={styles.statLabel}>{t("Mevcut Seri")}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={styles.statIconBox}>
              <Trophy size={32} color="#F59E0B" weight="fill" />
            </View>
            <Text style={styles.statValue}>{longestStreak}</Text>
            <Text style={styles.statLabel}>{t("En Uzun Seri")}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={styles.statIconBox}>
              <ChartPieSlice size={32} color="#10B981" weight="fill" />
            </View>
            <Text style={styles.statValue}>{Math.round(todayProgress)}%</Text>
            <Text style={styles.statLabel}>{t("Bugün")}</Text>
          </View>
        </View>

        {/* Current Week */}
        <View style={styles.weekSection} {...panResponder.panHandlers}>
          <Text style={styles.sectionLabel}>
            {weekOffset === 0 ? t("BU HAFTA") : weekOffset === -1 ? t("GEÇEN HAFTA") : t("GEÇMİŞ")}
          </Text>
          <Text style={styles.weekDateRange}>{weekDateRange}</Text>
          <View style={styles.weekRow}>
            {last7Days.map((day, i) => (
              <View key={i} style={styles.dayColumn}>
                <View
                  style={[
                    styles.dayDot,
                    day.met === true && styles.dayDotMet,
                    day.met === false && styles.dayDotMissed,
                    day.met === null && styles.dayDotToday,
                  ]}
                >
                  <Text style={styles.dayDotIcon}>
                    {day.met === true ? '✓' : day.met === false ? '✗' : day.met === null ? '⏳' : ''}
                  </Text>
                </View>
                <Text style={[
                  styles.dayName,
                  day.met === null && styles.dayNameToday,
                ]}>
                  {t(day.dayName)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Motivation Card */}
        <View style={styles.motivationCard}>
          <View style={styles.motivationIconContainer}>
            {motivation.icon}
          </View>
          <Text style={styles.motivationTitle}>{t(motivation.title)}</Text>
          <Text style={styles.motivationSubtitle}>{t(motivation.subtitle)}</Text>
        </View>

        {/* Bottom spacer */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: 64,
  },

  // ── Header ──
  header: {
    marginBottom: spacing.xl,
  },
  headerTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h1,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  // ── Hero Section ──
  heroSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingVertical: spacing.xl,
  },
  fireContainer: {
    marginBottom: spacing.md,
  },
  fireEmoji: {
    fontSize: 72,
  },
  streakNumber: {
    fontFamily: typography.family.heading,
    fontSize: 80,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -3,
    lineHeight: 88,
  },
  streakLabel: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.h3,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
    marginTop: spacing.xs,
  },

  // ── Stats Card ──
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statIconBox: {
    marginBottom: spacing.xs,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h2,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
  },
  statLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    fontWeight: typography.weights.medium as any,
  },
  statDivider: {
    width: 1,
    height: 48,
    backgroundColor: colors.border,
  },

  // ── Week Section ──
  weekSection: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
  },
  weekDateRange: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    marginTop: 4,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  dayColumn: {
    alignItems: 'center',
    gap: 8,
  },
  dayDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDotMet: {
    backgroundColor: colors.success,
  },
  dayDotMissed: {
    backgroundColor: colors.errorMuted,
  },
  dayDotToday: {
    backgroundColor: colors.primaryMuted,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  dayDotIcon: {
    fontSize: 14,
    color: colors.textInverse,
    fontWeight: typography.weights.bold as any,
  },
  dayName: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    fontWeight: typography.weights.medium as any,
  },
  dayNameToday: {
    color: colors.primary,
    fontWeight: typography.weights.bold as any,
  },

  // ── Motivation Card ──
  motivationCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  motivationIconContainer: {
    marginBottom: spacing.sm,
  },
  motivationTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  motivationSubtitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // ── Today Status Card ──
  todayStatusCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  todayStatusCardMet: {
    borderColor: 'rgba(15, 130, 67, 0.2)',
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
    width: '100%',
  },
  todayStatusEmojiContainer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayStatusEmoji: {
    fontSize: 28,
  },
  todayStatusTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
  },
  todayStatusTitleMet: {
    color: colors.success,
  },
  todayProgressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceHighlight,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  todayProgressBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  todayProgressBarFillMet: {
    backgroundColor: colors.success,
  },
  todayProgressText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    textAlign: 'center',
  },

  // ── Info Card ──
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  infoTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
    alignItems: 'flex-start',
  },
  infoBullet: {
    fontSize: 14,
    width: 24,
    textAlign: 'center',
  },
  infoText: {
    flex: 1,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
