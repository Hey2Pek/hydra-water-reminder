import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions, Modal, TextInput,
  KeyboardAvoidingView, Platform, Keyboard,
  TouchableWithoutFeedback, Animated, PanResponder,
} from 'react-native';
import { LiquidProgress } from '../../components/ui/LiquidProgress';
import { Drop } from 'phosphor-react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import { HydrationEngine } from '../../core/ai/hydrationEngine';
import {
  BEVERAGE_CATALOG, EXERCISE_PRESETS,
  type BeverageType, type ExercisePreset,
} from '../../core/beverageCatalog';
import {
  calculateExerciseHydration,
  getExerciseDistanceError,
  getIntensityLabel,
  type ExerciseIntensity,
} from '../../core/ai/exercise-hydration-engine';

const { width } = Dimensions.get('window');

const quickAddOptions = [100, 250, 500];

type ModalTab = 'water' | 'beverage' | 'exercise';

// ─── Duration presets for exercise ─────────────────────────
const durationPresets = [15, 30, 45, 60, 90, 120];
const intensityOptions: ExerciseIntensity[] = ['light', 'moderate', 'vigorous'];

const parseDecimalInput = (value: string): number | null => {
  if (!value.trim()) return null;
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
};

const formatPace = (totalSeconds: number, suffix: string): string => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds} ${suffix}`;
};

export default function DashboardScreen() {
  const {
    dailyGoal, baseGoal, consumed, addWater, todayLogs,
    userProfile, weatherTemp, weatherHumidity, weatherApparentTemp,
    weatherAdjustmentMl, lastWeatherGoalChangeMl, lastWeatherGoalChangeReason, customCups,
    todayBeverageLogs, todayExerciseLogs,
    addBeverage, addExercise,
    showQuickAddModal, setShowQuickAddModal,
  } = useAppStore();

  const [customAmount, setCustomAmount] = useState('');
  const [activeTab, setActiveTab] = useState<ModalTab>('water');

  // Exercise modal state
  const [selectedExercise, setSelectedExercise] = useState<ExercisePreset | null>(null);
  const [exerciseDuration, setExerciseDuration] = useState(30);
  const [exerciseDistance, setExerciseDistance] = useState('');
  const [exerciseIntensity, setExerciseIntensity] = useState<ExerciseIntensity>('moderate');

  const closeQuickAddModal = () => {
    Keyboard.dismiss();
    setSelectedExercise(null);
    setExerciseDuration(30);
    setExerciseDistance('');
    setExerciseIntensity('moderate');
    setShowQuickAddModal(false);
  };

  // Goal change animation
  const [goalChangeText, setGoalChangeText] = useState<string | null>(null);
  const [goalChangeOpacity] = useState(() => new Animated.Value(0));
  const prevGoalRef = useRef(dailyGoal);

  // Swipe-to-close for Quick Add Modal
  const [panY] = useState(() => new Animated.Value(0));
  const [panResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) => gs.dy > 5,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) {
          panY.setValue(gs.dy);
        }
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 100 || gs.vy > 0.5) {
          // Swipe down threshold met
          Animated.timing(panY, {
            toValue: Dimensions.get('window').height,
            duration: 250,
            useNativeDriver: true,
          }).start(() => {
            closeQuickAddModal();
            panY.setValue(0);
          });
        } else {
          // Spring back
          Animated.spring(panY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 8,
          }).start();
        }
      },
    })
  );

  // Reset panY when modal opens
  useEffect(() => {
    if (showQuickAddModal) {
      panY.setValue(0);
    }
  }, [panY, showQuickAddModal]);

  // Track current hour for greeting updates
  const [currentHourState, setCurrentHourState] = useState(new Date().getHours());

  const percentage = Math.min((consumed / dailyGoal) * 100, 100);
  const remaining = Math.max(dailyGoal - consumed, 0);
  const weatherImpact = weatherAdjustmentMl;
  const parsedExerciseDistance = parseDecimalInput(exerciseDistance);
  const exerciseDistanceError = useMemo(() => {
    if (!selectedExercise || !exerciseDistance.trim()) return null;
    if (parsedExerciseDistance === null) return 'Geçerli bir mesafe girin.';
    return getExerciseDistanceError({
      exerciseId: selectedExercise.id,
      durationMinutes: exerciseDuration,
      distance: parsedExerciseDistance,
      distanceUnit: selectedExercise.distanceUnit,
    });
  }, [exerciseDistance, exerciseDuration, parsedExerciseDistance, selectedExercise]);
  const exerciseEstimate = useMemo(() => {
    if (!selectedExercise) return null;
    return calculateExerciseHydration({
      exerciseId: selectedExercise.id,
      durationMinutes: exerciseDuration,
      weightKg: userProfile.weight,
      heightCm: userProfile.height,
      sweatLevel: userProfile.sweatLevel,
      distance: exerciseDistanceError ? null : parsedExerciseDistance,
      distanceUnit: selectedExercise.distanceUnit,
      manualIntensity: exerciseIntensity,
    });
  }, [
    exerciseDistanceError,
    exerciseDuration,
    exerciseIntensity,
    parsedExerciseDistance,
    selectedExercise,
    userProfile.height,
    userProfile.sweatLevel,
    userProfile.weight,
  ]);

  // ─── Goal change notification ─────────────────────
  useEffect(() => {
    const prevGoal = prevGoalRef.current;
    if (prevGoal !== dailyGoal && prevGoal > 0) {
      const diff = dailyGoal - prevGoal;
      const sign = diff > 0 ? '+' : '';
      setGoalChangeText(`Hedef: ${prevGoal} → ${dailyGoal} ml (${sign}${diff})`);
      Animated.sequence([
        Animated.timing(goalChangeOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(2500),
        Animated.timing(goalChangeOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start(() => setGoalChangeText(null));
    }
    prevGoalRef.current = dailyGoal;
  }, [dailyGoal, goalChangeOpacity]);

  // Periodically update current hour for greeting
  useEffect(() => {
    const interval = setInterval(() => {
      const newHour = new Date().getHours();
      setCurrentHourState((prev) => (prev !== newHour ? newHour : prev));
    }, 60 * 1000); // check every minute
    return () => clearInterval(interval);
  }, []);

  // Get current greeting based on user's wake/bed time
  const greeting = useMemo(() => {
    const hour = currentHourState;
    const wakeStr = userProfile.wakeUpTime || '07:00';
    const bedStr = userProfile.bedTime || '23:00';
    const wakeHour = parseInt(wakeStr.split(':')[0], 10);
    const bedHour = parseInt(bedStr.split(':')[0], 10);

    // Calculate effective hours for overnight schedules
    const effectiveHour = (bedHour <= wakeHour && hour < wakeHour) ? hour + 24 : hour;
    const effectiveBedHour = bedHour <= wakeHour ? bedHour + 24 : bedHour;
    const effectiveWakeHour = wakeHour;

    // Before bedtime by 1 hour → "İyi geceler"
    if (effectiveHour >= effectiveBedHour - 1) {
      return 'İyi geceler!';
    }
    // Evening (after 18:00 or within 3 hours of bed) → "İyi akşamlar"
    if (effectiveHour >= 18 || effectiveHour >= effectiveBedHour - 3) {
      return 'İyi akşamlar!';
    }
    // Morning (wake to noon) → "Günaydın"
    if (hour >= effectiveWakeHour && hour < 12) {
      return 'Günaydın!';
    }
    // Afternoon → "İyi günler"
    return 'İyi günler!';
  }, [currentHourState, userProfile.wakeUpTime, userProfile.bedTime]);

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

  // ─── Today's impact summary ───────────────────────
  const todayImpact = useMemo(() => {
    const bevComp = todayBeverageLogs.reduce((s, l) => s + l.waterCompensation, 0);
    const exComp = todayExerciseLogs.reduce((s, l) => s + l.waterCompensation, 0);
    const total = bevComp + exComp;

    // Build compact summary
    const parts: string[] = [];
    // Group beverages by emoji
    const emojiCounts: Record<string, number> = {};
    todayBeverageLogs.forEach((l) => {
      emojiCounts[l.emoji] = (emojiCounts[l.emoji] || 0) + l.quantity;
    });
    Object.entries(emojiCounts).forEach(([emoji, count]) => {
      parts.push(`${emoji}×${count}`);
    });
    // Add exercise
    todayExerciseLogs.forEach((l) => {
      parts.push(`${l.emoji}${l.durationMinutes}dk`);
    });

    return { bevComp, exComp, total, summary: parts.join(' '), hasEntries: parts.length > 0 };
  }, [todayBeverageLogs, todayExerciseLogs]);

  // ─── Unified activity log (water + beverage + exercise) ──
  const activityLog = useMemo(() => {
    type ActivityItem = {
      id: string;
      type: 'water' | 'beverage' | 'exercise';
      emoji: string;
      label: string;
      detail: string;
      timestamp: number;
    };

    const items: ActivityItem[] = [];

    todayLogs.forEach((log) => {
      items.push({
        id: log.id,
        type: 'water',
        emoji: '💧',
        label: `+${log.amount} ml su`,
        detail: '',
        timestamp: log.timestamp,
      });
    });

    todayBeverageLogs.forEach((log) => {
      items.push({
        id: log.id,
        type: 'beverage',
        emoji: log.emoji,
        label: `${log.beverageName}${log.quantity > 1 ? ` ×${log.quantity}` : ''}`,
        detail: log.waterCompensation > 0
          ? `+${log.waterCompensation} ml hedef`
          : 'Ek su gerektirmez',
        timestamp: log.timestamp,
      });
    });

    todayExerciseLogs.forEach((log) => {
      const distanceText = log.distance
        ? ` • ${String(log.distance).replace('.', ',')} ${log.distanceUnit ?? 'km'}`
        : '';
      items.push({
        id: log.id,
        type: 'exercise',
        emoji: log.emoji,
        label: `${log.exerciseName} — ${log.durationMinutes} dk${distanceText}`,
        detail: `${log.intensity ? `${getIntensityLabel(log.intensity)} • ` : ''}+${log.waterCompensation} ml hedef`,
        timestamp: log.timestamp,
      });
    });

    return items.sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);
  }, [todayLogs, todayBeverageLogs, todayExerciseLogs]);

  const handleQuickAdd = (amount: number) => {
    addWater(amount);
    closeQuickAddModal();
  };

  const handleCustomAdd = () => {
    const val = parseInt(customAmount, 10);
    if (val > 0) {
      addWater(val);
      setCustomAmount('');
      closeQuickAddModal();
    }
  };

  const handleBeverageAdd = (bev: BeverageType, qty: number = 1) => {
    addBeverage({
      beverageId: bev.id,
      beverageName: bev.name,
      emoji: bev.emoji,
      quantity: qty,
      waterCompensation: bev.waterCompensationMl * qty,
    });
    closeQuickAddModal();
  };

  const handleExerciseAdd = () => {
    if (!selectedExercise || !exerciseEstimate || exerciseDuration <= 0 || exerciseDistanceError) return;
    addExercise({
      exerciseId: selectedExercise.id,
      exerciseName: selectedExercise.name,
      emoji: selectedExercise.emoji,
      durationMinutes: exerciseDuration,
      distance: parsedExerciseDistance ?? undefined,
      distanceUnit: parsedExerciseDistance === null ? undefined : selectedExercise.distanceUnit,
      averageSpeedKmh: exerciseEstimate.averageSpeedKmh ?? undefined,
      paceSeconds: exerciseEstimate.paceSecondsPer100m
        ?? exerciseEstimate.paceSecondsPerKm
        ?? undefined,
      paceUnit: exerciseEstimate.paceSecondsPer100m
        ? 'per_100m'
        : exerciseEstimate.paceSecondsPerKm
          ? 'per_km'
          : undefined,
      intensity: exerciseEstimate.intensity,
      metValue: exerciseEstimate.metValue,
      calculationVersion: exerciseEstimate.calculationVersion,
      calculationBreakdown: exerciseEstimate.breakdown,
      waterCompensation: exerciseEstimate.waterCompensationMl,
    });
    closeQuickAddModal();
  };

  // Check which time slots have been "covered" by logs
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [wakeHour, wakeMinute = 0] = (userProfile.wakeUpTime || '07:00').split(':').map(Number);
  const [bedHour, bedMinute = 0] = (userProfile.bedTime || '23:00').split(':').map(Number);
  const wakeMinutes = wakeHour * 60 + wakeMinute;
  const bedMinutes = bedHour * 60 + bedMinute;
  const overnightSchedule = bedMinutes <= wakeMinutes;
  const adjustedCurrentMinutes = overnightSchedule && currentMinutes < wakeMinutes
    ? currentMinutes + 24 * 60
    : currentMinutes;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.greeting}>{greeting}</Text>
            <Drop size={32} color={colors.primary} weight="fill" />
          </View>
          <Text style={styles.contextText}>{nextDrink.message}</Text>
        </View>

        {/* Goal Change Notification */}
        {goalChangeText && (
          <Animated.View style={[styles.goalChangeBanner, { opacity: goalChangeOpacity }]}>
            <Text style={styles.goalChangeEmoji}>🎯</Text>
            <Text style={styles.goalChangeText}>{goalChangeText}</Text>
          </Animated.View>
        )}

        {/* Progress Circle Area */}
        <View style={styles.progressSection}>
          <View style={styles.progressRing}>
            <LiquidProgress
              size={width * 0.55}
              progress={percentage / 100}
              colors={[colors.primary, '#5CBAF2']}
            />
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

          {/* Today's Impact Card */}
          {todayImpact.hasEntries && (
            <View style={styles.impactCard}>
              <View style={styles.impactHeader}>
                <Text style={styles.impactEmoji}>📊</Text>
                <Text style={styles.impactTitle}>Bugünkü Etkiler</Text>
              </View>
              <Text style={styles.impactSummary}>
                {todayImpact.summary}
                {todayImpact.total > 0 ? ` → +${todayImpact.total} ml hedef` : ' · ek su hedefi yok'}
              </Text>
              <View style={styles.impactBarContainer}>
                <View style={styles.impactBar}>
                  <View
                    style={[
                      styles.impactBarBase,
                      { flex: baseGoal },
                    ]}
                  />
                  {todayImpact.bevComp > 0 && (
                    <View
                      style={[
                        styles.impactBarBeverage,
                        { flex: todayImpact.bevComp },
                      ]}
                    />
                  )}
                  {todayImpact.exComp > 0 && (
                    <View
                      style={[
                        styles.impactBarExercise,
                        { flex: todayImpact.exComp },
                      ]}
                    />
                  )}
                </View>
                <View style={styles.impactLegend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                    <Text style={styles.legendText}>Baz: {baseGoal}</Text>
                  </View>
                  {todayImpact.bevComp > 0 && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
                      <Text style={styles.legendText}>İçecek: +{todayImpact.bevComp}</Text>
                    </View>
                  )}
                  {todayImpact.exComp > 0 && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.secondary }]} />
                      <Text style={styles.legendText}>Egzersiz: +{todayImpact.exComp}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          )}

        </View>

        {/* Weather Impact Card */}
        {weatherTemp !== null && weatherHumidity !== null && (
          <View style={styles.weatherCard}>
            <Text style={styles.weatherIcon}>🌡️</Text>
            <View style={styles.weatherContent}>
              <Text style={styles.weatherTitle}>Hava Durumu Etkisi</Text>
              <Text style={styles.weatherDesc}>
                {userProfile.city ? `${userProfile.city} · ` : ''}{weatherTemp}°C, hissedilen{' '}
                {weatherApparentTemp ?? weatherTemp}°C ve %{weatherHumidity} nem. Saatlik plan{' '}
                {weatherImpact > 0 ? `hedefinize ${weatherImpact} ml ekliyor.` : 'için ek artış gerekmiyor.'}
              </Text>
              {lastWeatherGoalChangeReason === 'location-change' && lastWeatherGoalChangeMl !== 0 && (
                <Text style={styles.weatherChangeText}>
                  Konum değişikliği: kalan hedef {lastWeatherGoalChangeMl > 0 ? '+' : ''}{lastWeatherGoalChangeMl} ml
                </Text>
              )}
              <Text style={styles.weatherSource}>Veri: Open-Meteo</Text>
            </View>
          </View>
        )}

        {/* Timeline */}
        <View style={styles.timelineSection}>
          <Text style={styles.sectionLabel}>BUGÜNKÜ PLANINIZ</Text>
          {timeSlots.map((slot, i) => {
            let slotMinutes = slot.hour * 60 + slot.minute;
            if (overnightSchedule && slotMinutes < wakeMinutes) slotMinutes += 24 * 60;
            const isPast = slotMinutes < adjustedCurrentMinutes;
            const isCurrent = adjustedCurrentMinutes >= slotMinutes
              && adjustedCurrentMinutes < slotMinutes + 60;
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

        {/* Unified Activity Log */}
        {activityLog.length > 0 && (
          <View style={styles.logsSection}>
            <Text style={styles.sectionLabel}>BUGÜNKÜ AKTİVİTE</Text>
            {activityLog.map((item) => {
              const time = new Date(item.timestamp);
              const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`;
              return (
                <View key={item.id} style={styles.logRow}>
                  <View style={styles.logEmojiBox}>
                    {item.type === 'water' ? (
                      <Drop size={20} color="#5CBAF2" weight="fill" />
                    ) : (
                      <Text style={styles.logEmoji}>{item.emoji}</Text>
                    )}
                  </View>
                  <Text style={styles.logTime}>{timeStr}</Text>
                  <Text style={styles.logLabel}>{item.label}</Text>
                  {item.detail ? (
                    <Text style={styles.logDetail}>{item.detail}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        {/* Spacer for FAB */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Quick Add Modal — 3 Tabs */}
      <Modal
        visible={showQuickAddModal}
        transparent
        animationType="slide"
        onRequestClose={closeQuickAddModal}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={closeQuickAddModal}>
            <View style={{ flex: 1 }} />
          </TouchableWithoutFeedback>
          <Animated.View style={[styles.modalSheet, { transform: [{ translateY: panY }] }]}>
            <View {...panResponder.panHandlers} style={styles.modalHandleArea}>
              <View style={styles.modalHandle} />
            </View>

                  {/* Tab Selector */}
                  <View style={styles.tabRow}>
                    {([
                      { key: 'water' as ModalTab, label: 'Su' },
                      { key: 'beverage' as ModalTab, label: '☕ İçecek' },
                      { key: 'exercise' as ModalTab, label: '🏃 Egzersiz' },
                    ]).map((tab) => (
                      <TouchableOpacity
                        key={tab.key}
                        style={[styles.tab, activeTab === tab.key && styles.tabActive]}
                        onPress={() => setActiveTab(tab.key)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                          {tab.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* ─── Water Tab ─── */}
                  {activeTab === 'water' && (
                    <View>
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
                          placeholder="Özel miktar (ml)"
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
                  )}

                  {/* ─── Beverage Tab ─── */}
                  {activeTab === 'beverage' && (
                    <ScrollView
                      style={styles.beverageScroll}
                      showsVerticalScrollIndicator={false}
                      keyboardShouldPersistTaps="handled"
                    >
                      <Text style={styles.modalTitle}>İçecek Ekle</Text>
                      <Text style={styles.modalSubtitle}>
                        Bir içecek eklediğinizde günlük su hedefiniz otomatik olarak güncellenir.
                      </Text>

                      {/* Caffeine Section */}
                      <Text style={styles.beverageSectionLabel}>KAFEİNLİ İÇECEKLER</Text>
                      {BEVERAGE_CATALOG.filter((b) => b.category === 'caffeine').map((bev) => (
                        <TouchableOpacity
                          key={bev.id}
                          style={styles.beverageRow}
                          onPress={() => handleBeverageAdd(bev)}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.beverageEmoji}>{bev.emoji}</Text>
                          <View style={styles.beverageInfo}>
                            <Text style={styles.beverageName}>{bev.name}</Text>
                            <Text style={styles.beverageDesc}>{bev.description}</Text>
                          </View>
                          <View style={styles.beverageBadge}>
                            <Text style={styles.beverageBadgeText}>
                              {bev.waterCompensationMl > 0 ? `+${bev.waterCompensationMl}` : 'Nötr'}
                            </Text>
                            {bev.waterCompensationMl > 0 && <Text style={styles.beverageBadgeUnit}>ml</Text>}
                          </View>
                        </TouchableOpacity>
                      ))}

                      {/* Alcohol Section */}
                      <Text style={styles.beverageSectionLabel}>ALKOLLÜ İÇECEKLER</Text>
                      {BEVERAGE_CATALOG.filter((b) => b.category === 'alcohol').map((bev) => (
                        <TouchableOpacity
                          key={bev.id}
                          style={styles.beverageRow}
                          onPress={() => handleBeverageAdd(bev)}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.beverageEmoji}>{bev.emoji}</Text>
                          <View style={styles.beverageInfo}>
                            <Text style={styles.beverageName}>{bev.name}</Text>
                            <Text style={styles.beverageDesc}>{bev.description}</Text>
                          </View>
                          <View style={[styles.beverageBadge, styles.beverageBadgeAlcohol]}>
                            <Text style={[styles.beverageBadgeText, styles.beverageBadgeAlcoholText]}>+{bev.waterCompensationMl}</Text>
                            <Text style={[styles.beverageBadgeUnit, styles.beverageBadgeAlcoholText]}>ml</Text>
                          </View>
                        </TouchableOpacity>
                      ))}

                      {/* Other Section */}
                      <Text style={styles.beverageSectionLabel}>DİĞER İÇECEKLER</Text>
                      {BEVERAGE_CATALOG.filter((b) => b.category === 'other').map((bev) => (
                        <TouchableOpacity
                          key={bev.id}
                          style={styles.beverageRow}
                          onPress={() => handleBeverageAdd(bev)}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.beverageEmoji}>{bev.emoji}</Text>
                          <View style={styles.beverageInfo}>
                            <Text style={styles.beverageName}>{bev.name}</Text>
                            <Text style={styles.beverageDesc}>{bev.description}</Text>
                          </View>
                          <View style={[styles.beverageBadge, styles.beverageBadgeNeutral]}>
                            <Text style={[styles.beverageBadgeText, styles.beverageBadgeNeutralText]}>
                              {bev.waterCompensationMl > 0 ? `+${bev.waterCompensationMl}` : 'Nötr'}
                            </Text>
                            {bev.waterCompensationMl > 0 && (
                              <Text style={[styles.beverageBadgeUnit, styles.beverageBadgeNeutralText]}>ml</Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      ))}

                      {/* Bottom spacer */}
                      <View style={{ height: 20 }} />
                    </ScrollView>
                  )}

                  {/* ─── Exercise Tab ─── */}
                  {activeTab === 'exercise' && (
                    <ScrollView style={styles.beverageScroll} showsVerticalScrollIndicator={false}>
                      <Text style={styles.modalTitle}>Egzersiz Kaydet</Text>
                      <Text style={styles.modalSubtitle}>
                        Süre, tempo ve profilinize göre tahmini sıvı kaybınız hesaplanır.
                      </Text>

                      {/* Exercise type selection */}
                      <Text style={styles.beverageSectionLabel}>EGZERSİZ TÜRÜ</Text>
                      <View style={styles.exerciseGrid}>
                        {EXERCISE_PRESETS.map((ex) => (
                          <TouchableOpacity
                            key={ex.id}
                            style={[
                              styles.exerciseCard,
                              selectedExercise?.id === ex.id && styles.exerciseCardActive,
                            ]}
                            onPress={() => {
                              setSelectedExercise(ex);
                              setExerciseDistance('');
                              setExerciseIntensity(ex.defaultIntensity);
                            }}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.exerciseCardEmoji}>{ex.emoji}</Text>
                            <Text style={[
                              styles.exerciseCardName,
                              selectedExercise?.id === ex.id && styles.exerciseCardNameActive,
                            ]}>{ex.name}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      {/* Duration selection */}
                      {selectedExercise && (
                        <View>
                          <Text style={styles.beverageSectionLabel}>SÜRE</Text>
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.durationRow}
                          >
                            {durationPresets.map((mins) => (
                              <TouchableOpacity
                                key={mins}
                                style={[
                                  styles.durationChip,
                                  exerciseDuration === mins && styles.durationChipActive,
                                ]}
                                onPress={() => setExerciseDuration(mins)}
                                activeOpacity={0.7}
                              >
                                <Text style={[
                                  styles.durationChipText,
                                  exerciseDuration === mins && styles.durationChipTextActive,
                                ]}>{mins} dk</Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>

                          {selectedExercise.measurementKind === 'distance' && (
                            <View>
                              <Text style={styles.beverageSectionLabel}>
                                MESAFE (İSTEĞE BAĞLI)
                              </Text>
                              <View style={[
                                styles.exerciseDistanceRow,
                                exerciseDistanceError && styles.exerciseDistanceRowError,
                              ]}>
                                <TextInput
                                  style={styles.exerciseDistanceInput}
                                  value={exerciseDistance}
                                  onChangeText={setExerciseDistance}
                                  placeholder={selectedExercise.distanceUnit === 'm' ? 'Örn. 1000' : 'Örn. 4,0'}
                                  placeholderTextColor={colors.textTertiary}
                                  keyboardType="decimal-pad"
                                  returnKeyType="done"
                                  accessibilityLabel={`${selectedExercise.name} mesafesi`}
                                />
                                <Text style={styles.exerciseDistanceUnit}>
                                  {selectedExercise.distanceUnit}
                                </Text>
                              </View>
                              {exerciseDistanceError && (
                                <Text selectable style={styles.exerciseInputError}>
                                  {exerciseDistanceError}
                                </Text>
                              )}
                              {!exerciseDistance.trim() && (
                                <Text style={styles.exerciseHelperText}>
                                  Mesafeyi bilmiyorsanız aşağıdan yoğunluğu seçebilirsiniz.
                                </Text>
                              )}
                            </View>
                          )}

                          {(selectedExercise.measurementKind === 'intensity'
                            || !exerciseDistance.trim()) && (
                            <View>
                              <Text style={styles.beverageSectionLabel}>YOĞUNLUK</Text>
                              <View style={styles.intensityRow}>
                                {intensityOptions.map((intensity) => (
                                  <TouchableOpacity
                                    key={intensity}
                                    style={[
                                      styles.intensityChip,
                                      exerciseIntensity === intensity && styles.intensityChipActive,
                                    ]}
                                    onPress={() => setExerciseIntensity(intensity)}
                                    activeOpacity={0.7}
                                  >
                                    <Text style={[
                                      styles.intensityChipText,
                                      exerciseIntensity === intensity && styles.intensityChipTextActive,
                                    ]}>
                                      {getIntensityLabel(intensity)}
                                    </Text>
                                  </TouchableOpacity>
                                ))}
                              </View>
                            </View>
                          )}

                          {/* Preview */}
                          {exerciseEstimate && (
                          <View style={styles.exercisePreview}>
                            <Text style={styles.exercisePreviewText}>
                              {selectedExercise.emoji} {selectedExercise.name} — {exerciseDuration} dk
                            </Text>
                            {exerciseEstimate.averageSpeedKmh !== null && (
                              <Text selectable style={styles.exercisePreviewMeta}>
                                {exerciseEstimate.averageSpeedKmh.toFixed(1).replace('.', ',')} km/sa
                                {selectedExercise.id === 'swimming' && exerciseEstimate.paceSecondsPer100m
                                  ? ` • ${formatPace(exerciseEstimate.paceSecondsPer100m, '/100 m')}`
                                  : exerciseEstimate.paceSecondsPerKm
                                    ? ` • ${formatPace(exerciseEstimate.paceSecondsPerKm, 'dk/km')}`
                                    : ''}
                              </Text>
                            )}
                            <Text style={styles.exercisePreviewMeta}>
                              {getIntensityLabel(exerciseEstimate.intensity)} yoğunluk • {exerciseEstimate.metValue} MET
                            </Text>
                            <Text style={styles.exercisePreviewComp}>
                              Su hedefinize +{exerciseEstimate.waterCompensationMl} ml eklenecek
                            </Text>
                            {exerciseEstimate.breakdown.usedReferenceWeight && (
                              <Text selectable style={styles.exerciseProfileWarning}>
                                Kilo bilgisi olmadığı için 70 kg referans değer kullanıldı.
                              </Text>
                            )}
                            {exerciseEstimate.isCapped && (
                              <Text selectable style={styles.exerciseProfileWarning}>
                                Tahmin güvenli saatlik üst sınırla sınırlandı.
                              </Text>
                            )}
                          </View>
                          )}

                          <Text style={styles.exerciseEstimateNote}>
                            Bu değer tahmindir; hava etkisi günlük hedefte ayrıca hesaplanır.
                          </Text>

                          {/* Add button */}
                          <TouchableOpacity
                            style={[
                              styles.exerciseAddButton,
                              Boolean(exerciseDistanceError) && styles.exerciseAddButtonDisabled,
                            ]}
                            onPress={handleExerciseAdd}
                            disabled={Boolean(exerciseDistanceError)}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.exerciseAddButtonText}>Egzersiz Ekle</Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      {/* Bottom spacer */}
                      <View style={{ height: 20 }} />
                    </ScrollView>
                  )}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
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

  // ── Goal Change Banner ──
  goalChangeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(27, 96, 209, 0.1)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(27, 96, 209, 0.15)',
  },
  goalChangeEmoji: {
    fontSize: 16,
  },
  goalChangeText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.primary,
    fontWeight: typography.weights.semiBold as any,
    flex: 1,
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

  // ── Impact Card ──
  impactCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  impactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  impactEmoji: {
    fontSize: 16,
  },
  impactTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
  },
  impactSummary: {
    fontFamily: typography.family.primary,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  impactBarContainer: {
    gap: spacing.xs,
  },
  impactBar: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  impactBarBase: {
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  impactBarBeverage: {
    backgroundColor: colors.warning,
  },
  impactBarExercise: {
    backgroundColor: colors.secondary,
  },
  impactLegend: {
    flexDirection: 'row',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontFamily: typography.family.primary,
    fontSize: 10,
    color: colors.textTertiary,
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
  weatherChangeText: {
    color: colors.primary,
    fontFamily: typography.family.primary,
    fontSize: 10,
    marginTop: 5,
    fontWeight: typography.weights.semiBold as any,
  },
  weatherSource: {
    color: colors.textTertiary,
    fontFamily: typography.family.primary,
    fontSize: 10,
    marginTop: 4,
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

  // ── Activity Log ──
  logsSection: {
    marginBottom: spacing.xl,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  logEmojiBox: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logEmoji: {
    fontSize: 16,
  },
  logTime: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    width: 40,
  },
  logLabel: {
    flex: 1,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
  },
  logDetail: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.secondary,
    fontWeight: typography.weights.medium as any,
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
    maxHeight: '80%',
  },
  modalHandleArea: {
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surfaceHighlight,
    alignSelf: 'center',
  },
  modalTitle: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.sm,
    letterSpacing: -0.3,
  },
  modalSubtitle: {
    fontFamily: typography.family.primary,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    lineHeight: 18,
  },

  // ── Tabs ──
  tabRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.lg,
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontFamily: typography.family.primary,
    fontSize: 13,
    color: colors.textTertiary,
    fontWeight: typography.weights.medium as any,
  },
  tabTextActive: {
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
  },

  // ── Water Tab ──
  quickGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  quickCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 18,
    paddingVertical: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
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
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.border,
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

  // ── Beverage Tab ──
  beverageScroll: {
    maxHeight: 400,
  },
  beverageSectionLabel: {
    fontFamily: typography.family.primary,
    fontSize: 10,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  beverageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  beverageEmoji: {
    fontSize: 22,
    width: 32,
    textAlign: 'center',
  },
  beverageInfo: {
    flex: 1,
  },
  beverageName: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
    marginBottom: 2,
  },
  beverageDesc: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    lineHeight: 15,
  },
  beverageBadge: {
    backgroundColor: colors.warningMuted,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  beverageBadgeText: {
    fontFamily: typography.family.heading,
    fontSize: 13,
    color: colors.warning,
    fontWeight: typography.weights.semiBold as any,
  },
  beverageBadgeUnit: {
    fontFamily: typography.family.primary,
    fontSize: 9,
    color: colors.warning,
  },
  beverageBadgeAlcohol: {
    backgroundColor: colors.errorMuted,
  },
  beverageBadgeAlcoholText: {
    color: colors.error,
  },
  beverageBadgeNeutral: {
    backgroundColor: colors.successMuted,
  },
  beverageBadgeNeutralText: {
    color: colors.success,
  },

  // ── Exercise Tab ──
  exerciseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  exerciseCard: {
    width: (width - spacing.lg * 2 - spacing.lg * 2 - spacing.sm * 3) / 4,
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  exerciseCardActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  exerciseCardEmoji: {
    fontSize: 22,
  },
  exerciseCardName: {
    fontFamily: typography.family.primary,
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
    textAlign: 'center',
  },
  exerciseCardNameActive: {
    color: colors.primary,
  },
  durationRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  durationChip: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  durationChipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  durationChipText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  durationChipTextActive: {
    color: colors.primary,
  },
  exerciseDistanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: spacing.md,
  },
  exerciseDistanceRowError: {
    borderColor: colors.error,
  },
  exerciseDistanceInput: {
    flex: 1,
    minHeight: 48,
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  exerciseDistanceUnit: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.semiBold as any,
  },
  exerciseInputError: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.error,
    paddingTop: spacing.xs,
  },
  exerciseHelperText: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    lineHeight: 16,
    paddingTop: spacing.xs,
  },
  intensityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  intensityChip: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  intensityChipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  intensityChipText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  intensityChipTextActive: {
    color: colors.primary,
    fontWeight: typography.weights.semiBold as any,
  },
  exercisePreview: {
    backgroundColor: colors.secondaryMuted,
    borderRadius: 14,
    padding: spacing.md,
    marginTop: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(16, 124, 116, 0.1)',
  },
  exercisePreviewText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
    marginBottom: 4,
  },
  exercisePreviewComp: {
    fontFamily: typography.family.primary,
    fontSize: 12,
    color: colors.secondary,
    fontWeight: typography.weights.semiBold as any,
    marginTop: spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  exercisePreviewMeta: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    lineHeight: 17,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  exerciseProfileWarning: {
    fontFamily: typography.family.primary,
    fontSize: 10,
    lineHeight: 15,
    color: colors.warning,
    textAlign: 'center',
    paddingTop: spacing.xs,
  },
  exerciseEstimateNote: {
    fontFamily: typography.family.primary,
    fontSize: 10,
    lineHeight: 15,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingTop: spacing.sm,
  },
  exerciseAddButton: {
    backgroundColor: colors.secondary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: spacing.md,
    elevation: 3,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  exerciseAddButtonText: {
    fontFamily: typography.family.primary,
    color: colors.textInverse,
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.bold as any,
  },
  exerciseAddButtonDisabled: {
    opacity: 0.45,
  },

  // ── Info Banner ──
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
