import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions, Modal, TextInput,
  KeyboardAvoidingView, Platform, Keyboard,
  TouchableWithoutFeedback, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import { HydrationEngine } from '../../core/ai/hydrationEngine';
import {
  BEVERAGE_CATALOG, EXERCISE_PRESETS,
  type BeverageType, type ExercisePreset,
} from '../../core/beverageCatalog';

const { width } = Dimensions.get('window');

const quickAddOptions = [100, 250, 500];

type ModalTab = 'water' | 'beverage' | 'exercise';

// ─── Duration presets for exercise ─────────────────────────
const durationPresets = [15, 30, 45, 60, 90, 120];

export default function DashboardScreen() {
  const router = useRouter();
  const {
    dailyGoal, baseGoal, consumed, addWater, todayLogs,
    userProfile, weatherTemp, customCups,
    todayBeverageLogs, todayExerciseLogs,
    addBeverage, addExercise,
    showQuickAddModal, setShowQuickAddModal,
  } = useAppStore();

  const [customAmount, setCustomAmount] = useState('');
  const [activeTab, setActiveTab] = useState<ModalTab>('water');

  // Exercise modal state
  const [selectedExercise, setSelectedExercise] = useState<ExercisePreset | null>(null);
  const [exerciseDuration, setExerciseDuration] = useState(30);

  // Goal change animation
  const [goalChangeText, setGoalChangeText] = useState<string | null>(null);
  const goalChangeOpacity = useRef(new Animated.Value(0)).current;
  const prevGoalRef = useRef(dailyGoal);

  // Track current hour for greeting updates
  const [currentHourState, setCurrentHourState] = useState(new Date().getHours());

  const percentage = Math.min((consumed / dailyGoal) * 100, 100);
  const remaining = Math.max(dailyGoal - consumed, 0);

  const radius = (width * 0.55 - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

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
  }, [dailyGoal]);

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
      return 'İyi geceler! 🌜';
    }
    // Evening (after 18:00 or within 3 hours of bed) → "İyi akşamlar"
    if (effectiveHour >= 18 || effectiveHour >= effectiveBedHour - 3) {
      return 'İyi akşamlar! 🌙';
    }
    // Morning (wake to noon) → "Günaydın"
    if (hour >= effectiveWakeHour && hour < 12) {
      return 'Günaydın! ☀️';
    }
    // Afternoon → "İyi günler"
    return 'İyi günler! 💧';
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
        detail: `+${log.waterCompensation} ml hedef`,
        timestamp: log.timestamp,
      });
    });

    todayExerciseLogs.forEach((log) => {
      items.push({
        id: log.id,
        type: 'exercise',
        emoji: log.emoji,
        label: `${log.exerciseName} — ${log.durationMinutes} dk`,
        detail: `+${log.waterCompensation} ml hedef`,
        timestamp: log.timestamp,
      });
    });

    return items.sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);
  }, [todayLogs, todayBeverageLogs, todayExerciseLogs]);

  const handleQuickAdd = (amount: number) => {
    addWater(amount);
    setShowQuickAddModal(false);
  };

  const handleCustomAdd = () => {
    const val = parseInt(customAmount, 10);
    if (val > 0) {
      addWater(val);
      setCustomAmount('');
      setShowQuickAddModal(false);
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
    setShowQuickAddModal(false);
  };

  const handleExerciseAdd = () => {
    if (!selectedExercise || exerciseDuration <= 0) return;
    const compensation = Math.round(selectedExercise.compensationPerMinuteMl * exerciseDuration);
    addExercise({
      exerciseId: selectedExercise.id,
      exerciseName: selectedExercise.name,
      emoji: selectedExercise.emoji,
      durationMinutes: exerciseDuration,
      waterCompensation: compensation,
    });
    setSelectedExercise(null);
    setExerciseDuration(30);
    setShowQuickAddModal(false);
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
          <Text style={styles.greeting}>{greeting}</Text>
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

          {/* Today's Impact Card */}
          {todayImpact.hasEntries && (
            <View style={styles.impactCard}>
              <View style={styles.impactHeader}>
                <Text style={styles.impactEmoji}>📊</Text>
                <Text style={styles.impactTitle}>Bugünkü Etkiler</Text>
              </View>
              <Text style={styles.impactSummary}>
                {todayImpact.summary} → +{todayImpact.total} ml hedef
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

        {/* Unified Activity Log */}
        {activityLog.length > 0 && (
          <View style={styles.logsSection}>
            <Text style={styles.sectionLabel}>BUGÜNKÜ AKTİVİTE</Text>
            {activityLog.map((item) => {
              const time = new Date(item.timestamp);
              const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`;
              return (
                <View key={item.id} style={styles.logRow}>
                  <Text style={styles.logEmoji}>{item.emoji}</Text>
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
        onRequestClose={() => setShowQuickAddModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={() => { Keyboard.dismiss(); setShowQuickAddModal(false); }}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
                <View style={styles.modalSheet}>
                  <View style={styles.modalHandle} />

                  {/* Tab Selector */}
                  <View style={styles.tabRow}>
                    {([
                      { key: 'water' as ModalTab, label: '💧 Su', },
                      { key: 'beverage' as ModalTab, label: '☕ İçecek', },
                      { key: 'exercise' as ModalTab, label: '🏃 Egzersiz', },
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
                    <ScrollView style={styles.beverageScroll} showsVerticalScrollIndicator={false}>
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
                            <Text style={styles.beverageBadgeText}>+{bev.waterCompensationMl}</Text>
                            <Text style={styles.beverageBadgeUnit}>ml</Text>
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
                            <Text style={[styles.beverageBadgeText, styles.beverageBadgeNeutralText]}>+{bev.waterCompensationMl}</Text>
                            <Text style={[styles.beverageBadgeUnit, styles.beverageBadgeNeutralText]}>ml</Text>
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
                        Egzersiz türü ve süresine göre günlük su hedefiniz artırılır.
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
                            onPress={() => setSelectedExercise(ex)}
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

                          {/* Preview */}
                          <View style={styles.exercisePreview}>
                            <Text style={styles.exercisePreviewText}>
                              {selectedExercise.emoji} {selectedExercise.name} — {exerciseDuration} dk
                            </Text>
                            <Text style={styles.exercisePreviewComp}>
                              Su hedefinize +{Math.round(selectedExercise.compensationPerMinuteMl * exerciseDuration)} ml eklenecek
                            </Text>
                          </View>

                          {/* Add button */}
                          <TouchableOpacity
                            style={styles.exerciseAddButton}
                            onPress={handleExerciseAdd}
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
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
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
  logEmoji: {
    fontSize: 16,
    width: 24,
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
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surfaceHighlight,
    alignSelf: 'center',
    marginBottom: spacing.md,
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
