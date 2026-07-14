import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Switch, Alert, Modal,
  TextInput, KeyboardAvoidingView, Platform,
  Keyboard, TouchableWithoutFeedback,
} from 'react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore, Gender, ActivityLevel, SweatLevel } from '../../store/useAppStore';
import { useRouter } from 'expo-router';
import { HydrationEngine } from '../../core/ai/hydrationEngine';

interface SettingRowProps {
  label: string;
  value?: string;
  onPress?: () => void;
}

function SettingRow({ label, value, onPress }: SettingRowProps) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.settingRight}>
        {value && <Text style={styles.settingValue}>{value}</Text>}
      </View>
    </View>
  );
}

// ─── Options ──────────────────────────────────────────
const genderOptions: { label: string; value: Gender }[] = [
  { label: 'Erkek', value: 'male' },
  { label: 'Kadın', value: 'female' },
  { label: 'Diğer', value: 'other' },
];

const activityOptions: { label: string; desc: string; value: ActivityLevel }[] = [
  { label: 'Hareketsiz', desc: 'Masa başı iş, minimum hareket', value: 'sedentary' },
  { label: 'Az Aktif', desc: 'Hafif yürüyüşler, günlük hareketlilik', value: 'light' },
  { label: 'Orta Aktif', desc: 'Haftada 3-4 gün düzenli egzersiz', value: 'moderate' },
  { label: 'Çok Aktif', desc: 'Haftada 5-6 gün yoğun antrenman', value: 'active' },
  { label: 'Süper Aktif', desc: 'Profesyonel sporcu seviyesinde antrenman', value: 'very_active' },
];

const sweatOptions: { label: string; value: SweatLevel }[] = [
  { label: 'Az', value: 'low' },
  { label: 'Orta', value: 'moderate' },
  { label: 'Çok', value: 'heavy' },
];

const exerciseOptions = [0, 15, 30, 45, 60, 90, 120];
const caffeineOptions = [0, 1, 2, 3, 4, 5, 6];

const popularCities = [
  'İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Londra',
  'New York', 'Berlin', 'Tokyo', 'Dubai', 'Paris',
];

export default function SettingsScreen() {
  const router = useRouter();
  const {
    userProfile, dailyGoal, baseGoal, focusModeEnabled, toggleFocusMode,
    notificationsEnabled, toggleNotifications,
    setOnboarded, resetAll, updateProfile, setBaseGoal, setDailyGoal,
    todayBeverageLogs, todayExerciseLogs, recalculateDailyGoal,
  } = useAppStore();

  const [activeModal, setActiveModal] = useState<null | 'editProfile'>(null);

  // ─── Time validation helpers ───────────────────────
  const clampHour = (val: string): string => {
    const n = parseInt(val, 10);
    if (isNaN(n)) return '00';
    return String(Math.min(23, Math.max(0, n))).padStart(2, '0');
  };
  const clampMin = (val: string): string => {
    const n = parseInt(val, 10);
    if (isNaN(n)) return '00';
    return String(Math.min(59, Math.max(0, n))).padStart(2, '0');
  };

  // ─── Form state ───────────────────────────────────
  const [editAge, setEditAge] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editGender, setEditGender] = useState<Gender | null>(null);
  
  const [editActivity, setEditActivity] = useState<ActivityLevel>('moderate');
  const [editExercise, setEditExercise] = useState(30);
  const [editSweat, setEditSweat] = useState<SweatLevel>('moderate');
  const [editCaffeine, setEditCaffeine] = useState(1);
  
  const [editCity, setEditCity] = useState('');
  const [editCustomCity, setEditCustomCity] = useState('');
  
  const [wakeHour, setWakeHour] = useState('07');
  const [wakeMin, setWakeMin] = useState('00');
  const [bedHour, setBedHour] = useState('23');
  const [bedMin, setBedMin] = useState('00');

  const openEditProfile = () => {
    // Populate physical
    setEditAge(userProfile.age?.toString() ?? '');
    setEditWeight(userProfile.weight?.toString() ?? '');
    setEditHeight(userProfile.height?.toString() ?? '');
    setEditGender(userProfile.gender);
    
    // Populate lifestyle
    setEditActivity(userProfile.activityLevel);
    setEditExercise(userProfile.exerciseDuration);
    setEditSweat(userProfile.sweatLevel);
    setEditCaffeine(userProfile.caffeineIntake);
    
    // Populate city
    setEditCity(userProfile.city);
    setEditCustomCity(userProfile.city && !popularCities.includes(userProfile.city) ? userProfile.city : '');
    
    // Populate sleep
    const [wH, wM] = (userProfile.wakeUpTime || '07:00').split(':');
    const [bH, bM] = (userProfile.bedTime || '23:00').split(':');
    setWakeHour(wH); setWakeMin(wM);
    setBedHour(bH); setBedMin(bM);

    setActiveModal('editProfile');
  };

  const saveProfile = () => {
    const selectedCity = editCity || editCustomCity;
    const updates = {
      age: parseInt(editAge, 10) || null,
      weight: parseFloat(editWeight) || null,
      height: parseFloat(editHeight) || null,
      gender: editGender,
      activityLevel: editActivity,
      exerciseDuration: editExercise,
      sweatLevel: editSweat,
      caffeineIntake: editCaffeine,
      city: selectedCity,
      wakeUpTime: `${wakeHour.padStart(2, '0')}:${wakeMin.padStart(2, '0')}`,
      bedTime: `${bedHour.padStart(2, '0')}:${bedMin.padStart(2, '0')}`,
    };
    
    updateProfile(updates);
    
    // Recalculate goal
    const updatedProfile = { ...userProfile, ...updates };
    const base = HydrationEngine.calculateBaseGoal(updatedProfile);
    const dynamic = HydrationEngine.calculateDynamicGoal(base, updatedProfile);
    setBaseGoal(dynamic);
    
    setTimeout(() => recalculateDailyGoal(), 0);
    setActiveModal(null);
  };

  const handleResetOnboarding = () => {
    Alert.alert(
      'Sıfırla',
      'Tüm verilerinizi (su kayıtları dahil) silmek ister misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Her Şeyi Sıfırla',
          style: 'destructive',
          onPress: () => resetAll(),
        },
      ]
    );
  };

  const activityLabels: Record<string, string> = {
    sedentary: 'Hareketsiz',
    light: 'Az Aktif',
    moderate: 'Orta Aktif',
    active: 'Çok Aktif',
    very_active: 'Süper Aktif',
  };

  const sweatLabels: Record<string, string> = {
    low: 'Az',
    moderate: 'Orta',
    heavy: 'Çok',
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Ayarlar</Text>
      </View>

      {/* Profile Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>PROFİL</Text>
          <TouchableOpacity onPress={openEditProfile} activeOpacity={0.6} style={styles.editLink}>
            <Text style={styles.editLinkText}>Düzenle</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          <SettingRow label="Cinsiyet" value={userProfile.gender === 'male' ? 'Erkek' : userProfile.gender === 'female' ? 'Kadın' : userProfile.gender === 'other' ? 'Diğer' : '—'} />
          <SettingRow label="Yaş" value={userProfile.age ? `${userProfile.age} yaş` : '—'} />
          <SettingRow label="Kilo" value={userProfile.weight ? `${userProfile.weight} kg` : '—'} />
          <SettingRow label="Boy" value={userProfile.height ? `${userProfile.height} cm` : '—'} />
        </View>
      </View>

      {/* Lifestyle Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>YAŞAM TARZI</Text>
          <TouchableOpacity onPress={openEditProfile} activeOpacity={0.6} style={styles.editLink}>
            <Text style={styles.editLinkText}>Düzenle</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          <SettingRow label="Aktivite Seviyesi" value={activityLabels[userProfile.activityLevel] ?? '—'} />
          <SettingRow label="Egzersiz" value={`${userProfile.exerciseDuration} dk/gün`} />
          <SettingRow label="Terleme" value={sweatLabels[userProfile.sweatLevel] ?? '—'} />
          <SettingRow label="Kafein" value={`${userProfile.caffeineIntake} fincan/gün`} />
          <SettingRow label="Uyku" value={`${userProfile.wakeUpTime} — ${userProfile.bedTime}`} />
          <SettingRow label="Şehir" value={userProfile.city || '—'} />
        </View>
      </View>

      {/* Hydration Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>HİDRASYON</Text>
        <View style={styles.card}>
          <SettingRow label="Baz Hedef" value={`${baseGoal} ml`} />
          <SettingRow label="Bugünkü Hedef" value={dailyGoal !== baseGoal ? `${dailyGoal} ml (+${dailyGoal - baseGoal})` : `${dailyGoal} ml`} />
          {todayBeverageLogs.length > 0 && (
            <SettingRow label="Bugünkü İçecekler" value={`${todayBeverageLogs.length} içecek`} />
          )}
          {todayExerciseLogs.length > 0 && (
            <SettingRow label="Bugünkü Egzersiz" value={`${todayExerciseLogs.reduce((s, l) => s + l.durationMinutes, 0)} dk`} />
          )}
          <TouchableOpacity
            style={[styles.settingRow, { borderBottomWidth: 0 }]}
            onPress={() => router.push('/engine-info')}
            activeOpacity={0.7}
          >
            <Text style={styles.settingLabel}>Algoritma Nasıl Çalışır?</Text>
            <Text style={styles.editArrow}>›</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Modes */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>BİLDİRİMLER & MODLAR</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Su Hatırlatıcıları</Text>
              <Text style={styles.settingHint}>Her saat başı su içmenizi hatırlatır</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: colors.surfaceHighlight, true: colors.primaryMuted }}
              thumbColor={notificationsEnabled ? colors.primary : colors.textTertiary}
            />
          </View>
          <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Odaklanma Modu</Text>
              <Text style={styles.settingHint}>Çalışırken bildirim sıklığını azaltır</Text>
            </View>
            <Switch
              value={focusModeEnabled}
              onValueChange={toggleFocusMode}
              trackColor={{ false: colors.surfaceHighlight, true: colors.primaryMuted }}
              thumbColor={focusModeEnabled ? colors.primary : colors.textTertiary}
            />
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.resetButton} onPress={handleResetOnboarding} activeOpacity={0.7}>
          <Text style={styles.resetText}>Profili ve Verileri Sıfırla</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.version}>Hydra v1.0.7</Text>

      {/* ═══════════════════════════════════════════════════════════
          EDIT PROFILE MODAL (COMPREHENSIVE)
          ═══════════════════════════════════════════════════════════ */}
      <Modal
        visible={activeModal === 'editProfile'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
            <View style={styles.modalOverlay}>
              <View style={styles.modalSheetFullscreen}>
                <View style={styles.modalHandle} />
                <Text style={styles.modalTitle}>Profili Düzenle</Text>
                
                <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1, marginTop: spacing.md }}>
                  
                  {/* -- PHYSICAL -- */}
                  <Text style={styles.groupLabel}>FİZİKSEL BİLGİLER</Text>
                  <Text style={styles.fieldLabel}>CİNSİYET</Text>
                  <View style={styles.genderRow}>
                    {genderOptions.map((opt) => (
                      <TouchableOpacity
                        key={opt.value}
                        style={[styles.genderCard, editGender === opt.value && styles.genderCardActive]}
                        onPress={() => setEditGender(opt.value)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.genderText, editGender === opt.value && styles.genderTextActive]}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={styles.fieldRow}>
                    <View style={styles.fieldCol}>
                      <Text style={styles.fieldLabel}>YAŞ</Text>
                      <TextInput style={styles.fieldInput} value={editAge} onChangeText={setEditAge} keyboardType="number-pad" placeholder="—" placeholderTextColor={colors.textTertiary} />
                    </View>
                    <View style={styles.fieldCol}>
                      <Text style={styles.fieldLabel}>KİLO (kg)</Text>
                      <TextInput style={styles.fieldInput} value={editWeight} onChangeText={setEditWeight} keyboardType="decimal-pad" placeholder="—" placeholderTextColor={colors.textTertiary} />
                    </View>
                    <View style={styles.fieldCol}>
                      <Text style={styles.fieldLabel}>BOY (cm)</Text>
                      <TextInput style={styles.fieldInput} value={editHeight} onChangeText={setEditHeight} keyboardType="number-pad" placeholder="—" placeholderTextColor={colors.textTertiary} />
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* -- LIFESTYLE -- */}
                  <Text style={styles.groupLabel}>YAŞAM TARZI</Text>
                  <Text style={styles.fieldLabel}>AKTİVİTE SEVİYESİ</Text>
                  {activityOptions.map((opt) => (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.optionCard, editActivity === opt.value && styles.optionCardActive]}
                      onPress={() => setEditActivity(opt.value)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.optionLabel, editActivity === opt.value && styles.optionLabelActive]}>{opt.label}</Text>
                      <Text style={styles.optionDesc}>{opt.desc}</Text>
                    </TouchableOpacity>
                  ))}
                  
                  <Text style={styles.fieldLabel}>GÜNLÜK EGZERSİZ SÜRESİ</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                    {exerciseOptions.map((mins) => (
                      <TouchableOpacity
                        key={mins}
                        style={[styles.chipButton, editExercise === mins && styles.chipButtonActive]}
                        onPress={() => setEditExercise(mins)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.chipText, editExercise === mins && styles.chipTextActive]}>{mins === 0 ? 'Yok' : `${mins} dk`}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <Text style={styles.fieldLabel}>TERLEME SEVİYESİ</Text>
                  <View style={styles.genderRow}>
                    {sweatOptions.map((opt) => (
                      <TouchableOpacity
                        key={opt.value}
                        style={[styles.genderCard, editSweat === opt.value && styles.genderCardActive]}
                        onPress={() => setEditSweat(opt.value)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.genderText, editSweat === opt.value && styles.genderTextActive]}>{opt.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.fieldLabel}>GÜNLÜK KAFEİN (fincan)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                    {caffeineOptions.map((c) => (
                      <TouchableOpacity
                        key={c}
                        style={[styles.chipButton, editCaffeine === c && styles.chipButtonActive]}
                        onPress={() => setEditCaffeine(c)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.chipText, editCaffeine === c && styles.chipTextActive]}>{c}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <View style={styles.divider} />

                  {/* -- SLEEP -- */}
                  <Text style={styles.groupLabel}>UYKU SAATLERİ</Text>
                  <View style={styles.timeInputRow}>
                    <View style={styles.timeInputCol}>
                      <Text style={styles.fieldLabel}>☀️ UYANMA SAATİ</Text>
                      <View style={styles.timeCombo}>
                        <TextInput
                          style={styles.timeInput}
                          value={wakeHour}
                          onChangeText={(t) => setWakeHour(t.replace(/[^0-9]/g, '').slice(0, 2))}
                          onBlur={() => setWakeHour(clampHour(wakeHour))}
                          placeholder="07"
                          placeholderTextColor={colors.textTertiary}
                          keyboardType="number-pad"
                          maxLength={2}
                        />
                        <Text style={styles.timeColon}>:</Text>
                        <TextInput
                          style={styles.timeInput}
                          value={wakeMin}
                          onChangeText={(t) => setWakeMin(t.replace(/[^0-9]/g, '').slice(0, 2))}
                          onBlur={() => setWakeMin(clampMin(wakeMin))}
                          placeholder="00"
                          placeholderTextColor={colors.textTertiary}
                          keyboardType="number-pad"
                          maxLength={2}
                        />
                      </View>
                    </View>
                    <Text style={styles.timeSeparator}>→</Text>
                    <View style={styles.timeInputCol}>
                      <Text style={styles.fieldLabel}>🌙 YATMA SAATİ</Text>
                      <View style={styles.timeCombo}>
                        <TextInput
                          style={styles.timeInput}
                          value={bedHour}
                          onChangeText={(t) => setBedHour(t.replace(/[^0-9]/g, '').slice(0, 2))}
                          onBlur={() => setBedHour(clampHour(bedHour))}
                          placeholder="23"
                          placeholderTextColor={colors.textTertiary}
                          keyboardType="number-pad"
                          maxLength={2}
                        />
                        <Text style={styles.timeColon}>:</Text>
                        <TextInput
                          style={styles.timeInput}
                          value={bedMin}
                          onChangeText={(t) => setBedMin(t.replace(/[^0-9]/g, '').slice(0, 2))}
                          onBlur={() => setBedMin(clampMin(bedMin))}
                          placeholder="00"
                          placeholderTextColor={colors.textTertiary}
                          keyboardType="number-pad"
                          maxLength={2}
                        />
                      </View>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* -- CITY -- */}
                  <Text style={styles.groupLabel}>LOKASYON</Text>
                  <Text style={styles.fieldLabel}>ŞEHİR (İklim verisi için)</Text>
                  <TextInput
                    style={styles.cityInput}
                    value={editCustomCity}
                    onChangeText={(text) => { setEditCustomCity(text); setEditCity(''); }}
                    placeholder="Şehir adı..."
                    placeholderTextColor={colors.textTertiary}
                  />
                  <View style={styles.cityGrid}>
                    {popularCities.map((c) => (
                      <TouchableOpacity
                        key={c}
                        style={[styles.cityChip, (editCity === c || (editCustomCity === '' && editCity === c)) && styles.cityChipActive]}
                        onPress={() => { setEditCity(c); setEditCustomCity(''); }}
                      >
                        <Text style={[styles.cityChipText, (editCity === c) && styles.cityChipTextActive]}>{c}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  
                  <View style={{ height: 40 }} />
                </ScrollView>

                {/* Actions */}
                <View style={styles.modalButtons}>
                  <TouchableOpacity style={styles.cancelButton} onPress={() => setActiveModal(null)}>
                    <Text style={styles.cancelButtonText}>Vazgeç</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveButton} onPress={saveProfile}>
                    <Text style={styles.saveButtonText}>Değişiklikleri Kaydet</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  container: { paddingHorizontal: spacing.lg, paddingTop: 64, paddingBottom: spacing.xxl },
  header: { marginBottom: spacing.lg },
  title: { fontFamily: typography.family.heading, fontSize: typography.sizes.h1, color: colors.textPrimary, fontWeight: typography.weights.bold as any, letterSpacing: -0.5 },
  
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  editLink: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.primaryMuted,
  },
  editLinkText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.primary,
    fontWeight: typography.weights.semiBold as any,
  },

  section: { marginBottom: spacing.xl },
  sectionLabel: { fontFamily: typography.family.primary, fontSize: 11, color: colors.textTertiary, letterSpacing: 2, fontWeight: typography.weights.semiBold as any, marginBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, paddingHorizontal: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  settingLabel: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.textPrimary },
  settingRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  settingValue: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.textSecondary },
  editArrow: { fontSize: 20, color: colors.textTertiary, fontWeight: typography.weights.medium as any },
  settingHint: { fontFamily: typography.family.primary, fontSize: 11, color: colors.textTertiary, marginTop: 4, lineHeight: 16 },
  
  resetButton: { backgroundColor: colors.errorMuted, borderRadius: 14, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(242, 139, 130, 0.1)' },
  resetText: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.error, fontWeight: typography.weights.medium as any },
  version: { fontFamily: typography.family.primary, fontSize: typography.sizes.caption, color: colors.textTertiary, textAlign: 'center', marginTop: spacing.md },

  // Modal Base
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalSheetFullscreen: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, paddingBottom: spacing.xxl, height: '90%', borderWidth: 1, borderColor: colors.border },
  modalHandle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.surfaceHighlight, alignSelf: 'center', marginBottom: spacing.md },
  modalTitle: { fontFamily: typography.family.heading, fontSize: typography.sizes.h3, color: colors.textPrimary, fontWeight: typography.weights.semiBold as any, letterSpacing: -0.3, textAlign: 'center' },
  modalButtons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  cancelButton: { flex: 1, borderRadius: 14, height: 52, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.02)', borderWidth: 1, borderColor: 'rgba(0, 0, 0, 0.06)' },
  cancelButtonText: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.textSecondary },
  saveButton: { flex: 2, borderRadius: 14, height: 52, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary },
  saveButtonText: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.textInverse, fontWeight: typography.weights.bold as any },
  
  groupLabel: { fontFamily: typography.family.heading, fontSize: typography.sizes.h4, color: colors.textPrimary, fontWeight: typography.weights.bold as any, marginTop: spacing.lg, marginBottom: spacing.md },
  fieldLabel: { fontFamily: typography.family.primary, fontSize: 10, color: colors.textTertiary, letterSpacing: 2, fontWeight: typography.weights.semiBold as any, marginBottom: spacing.sm, marginTop: spacing.md },
  
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xl },
  horizontalScroll: { flexGrow: 0, marginBottom: spacing.sm },

  // Forms
  genderRow: { flexDirection: 'row', gap: spacing.sm },
  genderCard: { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  genderCardActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  genderText: { fontFamily: typography.family.primary, fontSize: typography.sizes.caption, color: colors.textSecondary, fontWeight: typography.weights.medium as any },
  genderTextActive: { color: colors.primary, fontWeight: typography.weights.bold as any },
  
  fieldRow: { flexDirection: 'row', gap: spacing.sm },
  fieldCol: { flex: 1 },
  fieldInput: { fontFamily: typography.family.heading, fontSize: typography.sizes.h3, color: colors.textPrimary, fontWeight: typography.weights.semiBold as any, backgroundColor: colors.background, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingVertical: 14, paddingHorizontal: spacing.md, textAlign: 'center' },
  
  optionCard: { backgroundColor: colors.background, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.sm },
  optionCardActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  optionLabel: { fontFamily: typography.family.primary, fontSize: typography.sizes.caption, color: colors.textPrimary, fontWeight: typography.weights.medium as any, marginBottom: 2 },
  optionLabelActive: { color: colors.primary, fontWeight: typography.weights.bold as any },
  optionDesc: { fontFamily: typography.family.primary, fontSize: 11, color: colors.textTertiary },
  
  chipButton: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 12, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, marginRight: spacing.xs },
  chipButtonActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  chipText: { fontFamily: typography.family.primary, fontSize: typography.sizes.caption, color: colors.textSecondary, fontWeight: typography.weights.medium as any },
  chipTextActive: { color: colors.primary, fontWeight: typography.weights.bold as any },
  
  cityInput: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.textPrimary, backgroundColor: colors.background, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingVertical: 14, paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  cityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  cityChip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  cityChipActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  cityChipText: { fontFamily: typography.family.primary, fontSize: typography.sizes.caption, color: colors.textSecondary, fontWeight: typography.weights.medium as any },
  cityChipTextActive: { color: colors.primary, fontWeight: typography.weights.bold as any },
  
  timeInputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, marginBottom: spacing.sm },
  timeInputCol: { flex: 1 },
  timeCombo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  timeInput: { fontFamily: typography.family.heading, fontSize: typography.sizes.h2, color: colors.textPrimary, fontWeight: typography.weights.semiBold as any, backgroundColor: colors.background, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingVertical: 14, width: 52, textAlign: 'center' },
  timeColon: { fontFamily: typography.family.heading, fontSize: typography.sizes.h2, color: colors.textPrimary, fontWeight: typography.weights.bold as any, marginHorizontal: 4 },
  timeSeparator: { fontSize: 22, color: colors.textTertiary, marginBottom: 18 },
});
