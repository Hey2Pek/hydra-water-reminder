import React, { useMemo, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Dimensions, Platform, Animated,
} from 'react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';

const { width } = Dimensions.get('window');

// ─── Motivational messages based on streak ───────────────────
function getMotivation(streak: number): { emoji: string; title: string; subtitle: string } {
  if (streak === 0) {
    return {
      emoji: '💪',
      title: 'Yeni bir başlangıç!',
      subtitle: 'Bugün hedefine ulaşarak serini başlat. Her gün küçük bir adım, büyük bir fark yaratır.',
    };
  }
  if (streak === 1) {
    return {
      emoji: '🌱',
      title: 'İlk adım atıldı!',
      subtitle: 'Harika! İlk günü tamamladın. Yarın da devam ederek serininin büyümesini izle.',
    };
  }
  if (streak <= 3) {
    return {
      emoji: '🔥',
      title: 'Ateşi yak!',
      subtitle: `${streak} gündür hedefine ulaşıyorsun. Alışkanlık oluşmaya başlıyor!`,
    };
  }
  if (streak <= 7) {
    return {
      emoji: '⚡',
      title: 'Bir hafta yaklaşıyor!',
      subtitle: `${streak} günlük seri! Tam bir hafta doldurmak için devam et. Sen yaparsın!`,
    };
  }
  if (streak <= 14) {
    return {
      emoji: '🏆',
      title: 'Harika gidiyorsun!',
      subtitle: `${streak} gündür durmaksızın devam ediyorsun. Bu bir alışkanlık haline geldi!`,
    };
  }
  if (streak <= 30) {
    return {
      emoji: '👑',
      title: 'Kral / Kraliçe!',
      subtitle: `${streak} günlük muhteşem bir seri! Hidrasyon konusunda bir efsane oluyorsun.`,
    };
  }
  return {
    emoji: '🌟',
    title: 'Efsane!',
    subtitle: `${streak} gündür asla pes etmedin. Bu azim ve kararlılık gerçekten ilham verici!`,
  };
}

// ─── Day names ───────────────────────────────────────────────
const DAY_NAMES_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export default function StreakScreen() {
  const {
    currentStreak, longestStreak, todayGoalMet,
    history, consumed, dailyGoal,
  } = useAppStore();

  // Fire pulse animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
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
  }, [currentStreak]);

  const motivation = useMemo(() => getMotivation(currentStreak), [currentStreak]);

  // Last 7 days data
  const last7Days = useMemo(() => {
    const days: Array<{
      dayName: string;
      date: string;
      met: boolean | null; // null = today (ongoing)
    }> = [];

    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayOfWeek = d.getDay(); // 0=Sun
      const dayIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Mon=0

      if (i === 0) {
        // Today
        days.push({
          dayName: DAY_NAMES_SHORT[dayIndex],
          date: dateStr,
          met: todayGoalMet ? true : null, // null means in progress
        });
      } else {
        // Past days — check history
        const record = history.find((h) => h.date === dateStr);
        const met = record ? record.consumed >= record.goal : false;
        days.push({
          dayName: DAY_NAMES_SHORT[dayIndex],
          date: dateStr,
          met,
        });
      }
    }

    return days;
  }, [history, todayGoalMet]);

  // Today's progress percentage
  const todayProgress = Math.min((consumed / dailyGoal) * 100, 100);

  return (
    <View style={styles.wrapper}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Seri</Text>
          <Text style={styles.headerSubtitle}>
            Her gün hedefine ulaş, serini koru!
          </Text>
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
            {currentStreak === 1 ? 'gün' : 'gün'} seri
          </Text>
        </View>

        {/* Streak Stats */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statEmoji}>🏅</Text>
            <Text style={styles.statValue}>{currentStreak}</Text>
            <Text style={styles.statLabel}>Mevcut Seri</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statEmoji}>🏆</Text>
            <Text style={styles.statValue}>{longestStreak}</Text>
            <Text style={styles.statLabel}>En Uzun Seri</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statEmoji}>📊</Text>
            <Text style={styles.statValue}>{Math.round(todayProgress)}%</Text>
            <Text style={styles.statLabel}>Bugün</Text>
          </View>
        </View>

        {/* Last 7 Days */}
        <View style={styles.weekSection}>
          <Text style={styles.sectionLabel}>SON 7 GÜN</Text>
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
                    {day.met === true ? '✓' : day.met === false ? '✗' : '⏳'}
                  </Text>
                </View>
                <Text style={[
                  styles.dayName,
                  day.met === null && styles.dayNameToday,
                ]}>
                  {day.dayName}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Motivation Card */}
        <View style={styles.motivationCard}>
          <Text style={styles.motivationEmoji}>{motivation.emoji}</Text>
          <Text style={styles.motivationTitle}>{motivation.title}</Text>
          <Text style={styles.motivationSubtitle}>{motivation.subtitle}</Text>
        </View>

        {/* Today's Status Card */}
        <View style={[
          styles.todayStatusCard,
          todayGoalMet && styles.todayStatusCardMet,
        ]}>
          <View style={styles.todayStatusHeader}>
            <Text style={styles.todayStatusEmoji}>
              {todayGoalMet ? '🎉' : '💧'}
            </Text>
            <Text style={[
              styles.todayStatusTitle,
              todayGoalMet && styles.todayStatusTitleMet,
            ]}>
              {todayGoalMet
                ? 'Bugünkü hedefe ulaştın!'
                : 'Bugünkü hedef devam ediyor'}
            </Text>
          </View>
          <View style={styles.todayProgressBarBg}>
            <View
              style={[
                styles.todayProgressBarFill,
                { width: `${todayProgress}%` },
                todayGoalMet && styles.todayProgressBarFillMet,
              ]}
            />
          </View>
          <Text style={styles.todayProgressText}>
            {consumed} / {dailyGoal} ml ({Math.round(todayProgress)}%)
          </Text>
        </View>

        {/* How Streaks Work */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>🤔 Seri nasıl çalışır?</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoBullet}>✅</Text>
            <Text style={styles.infoText}>
              Günlük su hedefinize ulaştığınızda seriniz 1 artar.
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoBullet}>❌</Text>
            <Text style={styles.infoText}>
              Bir gün hedefe ulaşılmazsa seri sıfırlanır.
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoBullet}>🏆</Text>
            <Text style={styles.infoText}>
              En uzun seriniz her zaman kayıtlı kalır.
            </Text>
          </View>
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
    gap: 4,
  },
  statEmoji: {
    fontSize: 20,
    marginBottom: 4,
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
    marginBottom: spacing.lg,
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
  motivationEmoji: {
    fontSize: 40,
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
    backgroundColor: 'rgba(15, 130, 67, 0.04)',
  },
  todayStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  todayStatusEmoji: {
    fontSize: 20,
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
