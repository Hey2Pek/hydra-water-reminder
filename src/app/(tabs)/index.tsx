import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions, Modal, TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import { HydrationEngine } from '../../core/ai/hydrationEngine';

const { width } = Dimensions.get('window');

const quickAddOptions = [100, 250, 500];

export default function DashboardScreen() {
  const router = useRouter();
  const {
    dailyGoal, consumed, addWater, todayLogs,
    userProfile, weatherTemp, customCups,
  } = useAppStore();

  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [customAmount, setCustomAmount] = useState('');

  const percentage = Math.min((consumed / dailyGoal) * 100, 100);
  const remaining = Math.max(dailyGoal - consumed, 0);

  const radius = (width * 0.55 - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  // Get current greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Günaydın, güzel çiçeğim';
    if (hour < 17) return 'Tünaydın, güzel çiçeğim';
    return 'İyi akşamlar, güzel çiçeğim';
  }, []);

  // Next drink suggestion
  const nextDrink = useMemo(() => {
    const lastLog = todayLogs.length > 0
      ? todayLogs[todayLogs.length - 1].timestamp
      : null;
    return HydrationEngine.getNextDrinkTime(
      lastLog,
      userProfile.wakeUpTime,
      userProfile.bedTime
    );
  }, [todayLogs, userProfile]);

  // Time slots for timeline
  const timeSlots = useMemo(() => {
    return HydrationEngine.generateTimeSlots(
      dailyGoal,
      userProfile.wakeUpTime,
      userProfile.bedTime,
      consumed
    );
  }, [dailyGoal, userProfile, consumed]);

  const handleQuickAdd = (amount: number) => {
    addWater(amount);
    setShowQuickAdd(false);
  };

  const handleCustomAdd = () => {
    const val = parseInt(customAmount, 10);
    if (val > 0) {
      addWater(val);
      setCustomAmount('');
      setShowQuickAdd(false);
    }
  };

  // Check which time slots have been "covered" by logs
  const currentHour = new Date().getHours();

  return (
    <View style={styles.wrapper}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>{greeting} 🌸</Text>
          <Text style={styles.contextText}>{nextDrink.message}</Text>
        </View>

        {/* Progress Circle Area */}
        <View style={styles.progressSection}>
          <View style={styles.progressRing}>
            <Svg width={width * 0.55} height={width * 0.55}>
              {/* Background Track Circle */}
              <Circle
                cx={width * 0.55 / 2}
                cy={width * 0.55 / 2}
                r={radius}
                stroke={colors.border}
                strokeWidth={5}
                fill="transparent"
              />
              {/* Active Progress Circle */}
              <Circle
                cx={width * 0.55 / 2}
                cy={width * 0.55 / 2}
                r={radius}
                stroke={percentage >= 100 ? colors.success : colors.primary}
                strokeWidth={5}
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${width * 0.55 / 2} ${width * 0.55 / 2})`}
              />
            </Svg>
            <View style={styles.ringContent}>
              <Text style={styles.consumedText}>{consumed}</Text>
              <Text style={styles.unitText}>ml</Text>
              <Text style={styles.goalText}>/ {dailyGoal} ml</Text>
            </View>
          </View>

          {/* Percentage Badge */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{Math.round(percentage)}%</Text>
              <Text style={styles.statLabel}>tamamlandı</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{remaining}</Text>
              <Text style={styles.statLabel}>ml kaldı</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{todayLogs.length}</Text>
              <Text style={styles.statLabel}>içildi</Text>
            </View>
          </View>

          {/* Algorithm Transparency Info Banner */}
          <TouchableOpacity
            style={styles.infoBanner}
            onPress={() => router.push('/engine-info')}
            activeOpacity={0.7}
          >
            <Text style={styles.infoBannerEmoji}>🔬</Text>
            <View style={styles.infoBannerContent}>
              <Text style={styles.infoBannerTitle}>Akıllı Hidrasyon Motoru</Text>
              <Text style={styles.infoBannerText}>
                Planınızın arkasındaki bilimsel formülleri ve zamanlama algoritmasını inceleyin.
              </Text>
            </View>
            <Text style={styles.infoBannerArrow}>→</Text>
          </TouchableOpacity>
        </View>

        {/* Weather Impact Card */}
        {weatherTemp !== null && weatherTemp > 28 && (
          <View style={styles.weatherCard}>
            <Text style={styles.weatherIcon}>🌡️</Text>
            <View style={styles.weatherContent}>
              <Text style={styles.weatherTitle}>Hava Durumu Etkisi</Text>
              <Text style={styles.weatherDesc}>
                Hava {weatherTemp}°C — bugün su hedefiniz{' '}
                {Math.round((weatherTemp - 28) * 50)}ml artırıldı.
              </Text>
            </View>
          </View>
        )}

        {/* Timeline */}
        <View style={styles.timelineSection}>
          <Text style={styles.sectionLabel}>BUGÜNKÜ PLANINIZ</Text>
          {timeSlots.map((slot, i) => {
            const isPast = slot.hour < currentHour;
            const isCurrent = slot.hour === currentHour;
            return (
              <View
                key={i}
                style={[
                  styles.timelineRow,
                  isCurrent && styles.timelineRowCurrent,
                ]}
              >
                <Text style={[
                  styles.timelineTime,
                  isPast && styles.timelinePast,
                ]}>
                  {slot.label}
                </Text>
                <View style={styles.timelineDot}>
                  <View
                    style={[
                      styles.dot,
                      isPast && styles.dotPast,
                      isCurrent && styles.dotCurrent,
                    ]}
                  />
                </View>
                <View style={styles.timelineInfo}>
                  <Text style={[
                    styles.timelineAmount,
                    isPast && styles.timelinePast,
                  ]}>
                    {slot.amount} ml
                  </Text>
                  <Text style={styles.timelineReason}>{slot.reason}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Recent Logs */}
        {todayLogs.length > 0 && (
          <View style={styles.logsSection}>
            <Text style={styles.sectionLabel}>SON İÇİLENLER</Text>
            {todayLogs.slice(-5).reverse().map((log) => {
              const time = new Date(log.timestamp);
              const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`;
              return (
                <View key={log.id} style={styles.logRow}>
                  <Text style={styles.logTime}>{timeStr}</Text>
                  <Text style={styles.logAmount}>+{log.amount} ml</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Spacer for FAB */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowQuickAdd(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.fabText}>+ Su Ekle</Text>
      </TouchableOpacity>

      {/* Quick Add Modal */}
      <Modal
        visible={showQuickAdd}
        transparent
        animationType="slide"
        onRequestClose={() => setShowQuickAdd(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowQuickAdd(false)}
        >
          <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Su Ekle</Text>

            {/* Quick options */}
            <View style={styles.quickGrid}>
              {quickAddOptions.map((amount) => (
                <TouchableOpacity
                  key={amount}
                  style={styles.quickCard}
                  onPress={() => handleQuickAdd(amount)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickAmount}>{amount}</Text>
                  <Text style={styles.quickUnit}>ml</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Custom cups */}
            {customCups.length > 0 && (
              <View style={styles.customCupsRow}>
                {customCups.map((cup) => (
                  <TouchableOpacity
                    key={cup.id}
                    style={styles.customCupChip}
                    onPress={() => handleQuickAdd(cup.amount)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.customCupName}>{cup.name}</Text>
                    <Text style={styles.customCupAmount}>{cup.amount}ml</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Custom input */}
            <View style={styles.customInputRow}>
              <TextInput
                style={styles.customInput}
                value={customAmount}
                onChangeText={setCustomAmount}
                placeholder="Özel miktar"
                placeholderTextColor={colors.textTertiary}
                keyboardType="number-pad"
              />
              <TouchableOpacity
                style={[styles.customButton, !customAmount && styles.customButtonDisabled]}
                onPress={handleCustomAdd}
                disabled={!customAmount}
                activeOpacity={0.8}
              >
                <Text style={styles.customButtonText}>Ekle</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const RING_SIZE = width * 0.55;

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
  greeting: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h1,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -0.5,
  },
  contextText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  // ── Progress Ring ──
  progressSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  progressRing: {
    width: RING_SIZE,
    height: RING_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  ringContent: {
    position: 'absolute',
    alignItems: 'center',
  },
  consumedText: {
    fontFamily: typography.family.heading,
    fontSize: 48,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as any,
    letterSpacing: -2,
  },
  unitText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textTertiary,
    marginTop: -4,
  },
  goalText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },

  // ── Stats ──
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    width: '100%',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
  },
  statLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },

  // ── Weather Card ──
  weatherCard: {
    flexDirection: 'row',
    backgroundColor: colors.warningMuted,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(245, 200, 105, 0.1)',
    padding: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  weatherIcon: {
    fontSize: 24,
  },
  weatherContent: {
    flex: 1,
  },
  weatherTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.warning,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: 4,
  },
  weatherDesc: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  // ── Timeline ──
  timelineSection: {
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
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: spacing.md,
  },
  timelineRowCurrent: {
    backgroundColor: colors.primaryMuted,
    marginHorizontal: -spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
  },
  timelineTime: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    width: 48,
    fontWeight: typography.weights.medium as any,
  },
  timelinePast: {
    color: colors.textTertiary,
    opacity: 0.6,
  },
  timelineDot: {
    width: 20,
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceHighlight,
  },
  dotPast: {
    backgroundColor: colors.success,
    opacity: 0.5,
  },
  dotCurrent: {
    backgroundColor: colors.primary,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  timelineInfo: {
    flex: 1,
  },
  timelineAmount: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
  },
  timelineReason: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: 2,
  },

  // ── Recent Logs ──
  logsSection: {
    marginBottom: spacing.xl,
  },
  logRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logTime: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
  },
  logAmount: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.caption,
    color: colors.success,
    fontWeight: typography.weights.medium as any,
  },

  // ── FAB ──
  fab: {
    position: 'absolute',
    bottom: 100,
    alignSelf: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 18,
    paddingHorizontal: 38,
    borderRadius: 50,
    elevation: 6,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  fabText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textInverse,
    fontWeight: typography.weights.bold as any,
    letterSpacing: 0.5,
  },

  // ── Modal ──
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surfaceHighlight,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.lg,
    letterSpacing: -0.3,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  quickCard: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    borderRadius: 18,
    paddingVertical: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
  },
  quickAmount: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h2,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
  },
  quickUnit: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  customCupsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  customCupChip: {
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  customCupName: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  customCupAmount: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
  },
  customInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  customInput: {
    flex: 1,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 16,
    paddingHorizontal: spacing.lg,
  },
  customButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingHorizontal: 26,
    justifyContent: 'center',
    elevation: 3,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  customButtonDisabled: {
    opacity: 0.3,
    shadowOpacity: 0,
  },
  customButtonText: {
    fontFamily: typography.family.primary,
    color: colors.textInverse,
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.bold as any,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(168, 199, 250, 0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(168, 199, 250, 0.1)',
    padding: spacing.md,
    marginTop: spacing.md,
    width: '100%',
    gap: spacing.md,
  },
  infoBannerEmoji: {
    fontSize: 20,
  },
  infoBannerContent: {
    flex: 1,
  },
  infoBannerTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.caption,
    color: colors.primary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: 2,
  },
  infoBannerText: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  infoBannerArrow: {
    fontSize: 18,
    color: colors.primary,
    paddingLeft: spacing.xs,
  },
});
