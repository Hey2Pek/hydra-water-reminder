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
  editIcon?: boolean;
}

function SettingRow({ label, value, onPress, editIcon = false }: SettingRowProps) {
  return (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.settingRight}>
        {value && <Text style={styles.settingValue}>{value}</Text>}
        {onPress && <Text style={styles.editArrow}>›</Text>}
      </View>
    </TouchableOpacity>
  );
}

// ─── Gender options ──────────────────────────────────────────
const genderOptions: { label: string; value: Gender }[] = [
  { label: 'Erkek', value: 'male' },
  { label: 'Kadın', value: 'female' },
  { label: 'Diğer', value: 'other' },
];

// ─── Activity options ────────────────────────────────────────
const activityOptions: { label: string; desc: string; value: ActivityLevel }[] = [
  { label: 'Hareketsiz', desc: 'Masa başı iş, minimum hareket', value: 'sedentary' },
  { label: 'Az Aktif', desc: 'Hafif yürüyüşler, günlük hareketlilik', value: 'light' },
  { label: 'Orta Aktif', desc: 'Haftada 3-4 gün düzenli egzersiz', value: 'moderate' },
  { label: 'Çok Aktif', desc: 'Haftada 5-6 gün yoğun antrenman', value: 'active' },
  { label: 'Süper Aktif', desc: 'Profesyonel sporcu seviyesinde antrenman', value: 'very_active' },
];

// ─── Sweat options ───────────────────────────────────────────
const sweatOptions: { label: string; value: SweatLevel }[] = [
  { label: 'Az', value: 'low' },
  { label: 'Orta', value: 'moderate' },
  { label: 'Çok', value: 'heavy' },
];

// ─── Exercise options ────────────────────────────────────────
const exerciseOptions = [0, 15, 30, 45, 60, 90, 120];

// ─── Caffeine options ────────────────────────────────────────
const caffeineOptions = [0, 1, 2, 3, 4, 5, 6];

// ─── Popular cities ──────────────────────────────────────────
const popularCities = [
  'İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Londra',
  'New York', 'Berlin', 'Tokyo', 'Dubai', 'Paris',
];

type EditModal = null | 'physical' | 'lifestyle' | 'city' | 'sleep';

export default function SettingsScreen() {
  const router = useRouter();
  const {
    userProfile, dailyGoal, baseGoal, focusModeEnabled, toggleFocusMode,
    notificationsEnabled, toggleNotifications,
    setOnboarded, resetAll, updateProfile, setBaseGoal, setDailyGoal,
    todayBeverageLogs, todayExerciseLogs, recalculateDailyGoal,
  } = useAppStore();

  // ─── Current editing modal ─────────────────────────────────
  const [activeModal, setActiveModal] = useState<EditModal>(null);

  // ─── Physical form state ───────────────────────────────────
  const [editAge, setEditAge] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editGender, setEditGender] = useState<Gender | null>(null);

  // ─── Lifestyle form state ──────────────────────────────────
  const [editActivity, setEditActivity] = useState<ActivityLevel>('moderate');
  const [editExercise, setEditExercise] = useState(30);
  const [editSweat, setEditSweat] = useState<SweatLevel>('moderate');
  const [editCaffeine, setEditCaffeine] = useState(1);

  // ─── City form state ───────────────────────────────────────
  const [editCity, setEditCity] = useState('');
  const [editCustomCity, setEditCustomCity] = useState('');

  // ─── Sleep form state ──────────────────────────────────────
  const [wakeHour, setWakeHour] = useState('07');
  const [wakeMin, setWakeMin] = useState('00');
  const [bedHour, setBedHour] = useState('23');
  const [bedMin, setBedMin] = useState('00');

  // ─── Open modal helpers ────────────────────────────────────
  const openPhysical = () => {
    setEditAge(userProfile.age?.toString() ?? '');
    setEditWeight(userProfile.weight?.toString() ?? '');
    setEditHeight(userProfile.height?.toString() ?? '');
    setEditGender(userProfile.gender);
    setActiveModal('physical');
  };

  const openLifestyle = () => {
    setEditActivity(userProfile.activityLevel);
    setEditExercise(userProfile.exerciseDuration);
    setEditSweat(userProfile.sweatLevel);
    setEditCaffeine(userProfile.caffeineIntake);
    setActiveModal('lifestyle');
  };

  const openCity = () => {
    setEditCity(userProfile.city);
    setEditCustomCity(userProfile.city && !popularCities.includes(userProfile.city) ? userProfile.city : '');
    setActiveModal('city');
  };

  const openSleep = () => {
    setWakeHour(userProfile.wakeUpTime ? userProfile.wakeUpTime.split(':')[0] : '07');
    setWakeMin(userProfile.wakeUpTime ? userProfile.wakeUpTime.split(':')[1] : '00');
    setBedHour(userProfile.bedTime ? userProfile.bedTime.split(':')[0] : '23');
    setBedMin(userProfile.bedTime ? userProfile.bedTime.split(':')[1] : '00');
    setActiveModal('sleep');
  };

  // ─── Save helpers with goal recalculation ──────────────────
  const recalcGoal = (updatedProfile: typeof userProfile) => {
    const base = HydrationEngine.calculateBaseGoal(updatedProfile);
    const dynamic = HydrationEngine.calculateDynamicGoal(base, updatedProfile);
    setBaseGoal(dynamic);
    // Recalculate daily goal (base + today's compensations)
    setTimeout(() => recalculateDailyGoal(), 0);
  };

  const savePhysical = () => {
    const updates = {
      age: parseInt(editAge, 10) || null,
      weight: parseFloat(editWeight) || null,
      height: parseFloat(editHeight) || null,
      gender: editGender,
    };
    updateProfile(updates);
    const updatedProfile = { ...userProfile, ...updates };
    recalcGoal(updatedProfile);
    setActiveModal(null);
  };

  const saveLifestyle = () => {
    const updates = {
      activityLevel: editActivity,
      exerciseDuration: editExercise,
      sweatLevel: editSweat,
      caffeineIntake: editCaffeine,
    };
    updateProfile(updates);
    const updatedProfile = { ...userProfile, ...updates };
    recalcGoal(updatedProfile);
    setActiveModal(null);
  };

  const saveCity = () => {
    const selectedCity = editCity || editCustomCity;
    updateProfile({ city: selectedCity });
    setActiveModal(null);
  };

  const saveSleep = () => {
    updateProfile({
      wakeUpTime: `${wakeHour}:${wakeMin}`,
      bedTime: `${bedHour}:${bedMin}`,
    });
    setActiveModal(null);
  };

  const handleResetOnboarding = () => {
    Alert.alert(
      'Profili Sıfırla',
      'Tanıtım akışını baştan başlatırken geçmiş su tüketimi verilerinizi (günlük içilen sular ve analiz raporları) de tamamen silmek ister misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sadece Profili Sıfırla',
          onPress: () => setOnboarded(false),
        },
        {
          text: 'Evet, Her Şeyi Sıfırla',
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
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Ayarlar</Text>
      </View>

      {/* Profile Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>PROFİL</Text>
        <View style={styles.card}>
          <SettingRow
            label="Cinsiyet"
            value={userProfile.gender === 'male' ? 'Erkek' : userProfile.gender === 'female' ? 'Kadın' : userProfile.gender === 'other' ? 'Diğer' : '—'}
            onPress={openPhysical}
          />
          <SettingRow label="Yaş" value={userProfile.age ? `${userProfile.age} yaş` : '—'} onPress={openPhysical} />
          <SettingRow label="Kilo" value={userProfile.weight ? `${userProfile.weight} kg` : '—'} onPress={openPhysical} />
          <SettingRow label="Boy" value={userProfile.height ? `${userProfile.height} cm` : '—'} onPress={openPhysical} />
        </View>
      </View>

      {/* Lifestyle Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>YAŞAM TARZI</Text>
        <View style={styles.card}>
          <SettingRow
            label="Aktivite Seviyesi"
            value={activityLabels[userProfile.activityLevel] ?? '—'}
            onPress={openLifestyle}
          />
          <SettingRow
            label="Egzersiz"
            value={`${userProfile.exerciseDuration} dk/gün`}
            onPress={openLifestyle}
          />
          <SettingRow
            label="Terleme"
            value={sweatLabels[userProfile.sweatLevel] ?? '—'}
            onPress={openLifestyle}
          />
          <SettingRow
            label="Kafein"
            value={`${userProfile.caffeineIntake} fincan/gün`}
            onPress={openLifestyle}
          />
          <SettingRow
            label="Uyku"
            value={`${userProfile.wakeUpTime} — ${userProfile.bedTime}`}
            onPress={openSleep}
          />
          <SettingRow
            label="Şehir"
            value={userProfile.city || '—'}
            onPress={openCity}
          />
        </View>
      </View>

      {/* Hydration Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>HİDRASYON</Text>
        <View style={styles.card}>
          <SettingRow label="Baz Hedef" value={`${baseGoal} ml`} />
          <SettingRow 
            label="Bugünkü Hedef" 
            value={dailyGoal !== baseGoal ? `${dailyGoal} ml (+${dailyGoal - baseGoal})` : `${dailyGoal} ml`} 
          />
          {todayBeverageLogs.length > 0 && (
            <SettingRow 
              label="Bugünkü İçecekler" 
              value={`${todayBeverageLogs.length} içecek`} 
            />
          )}
          {todayExerciseLogs.length > 0 && (
            <SettingRow 
              label="Bugünkü Egzersiz" 
              value={`${todayExerciseLogs.reduce((s, l) => s + l.durationMinutes, 0)} dk`} 
            />
          )}
          <SettingRow
            label="Algoritma Nasıl Çalışır?"
            value="İncele"
            onPress={() => router.push('/engine-info')}
          />
        </View>
      </View>

      {/* Modes */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>BİLDİRİMLER & MODLAR</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Su Hatırlatıcıları</Text>
              <Text style={styles.settingHint}>
                Her saat başı su içmenizi hatırlatır
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{
                false: colors.surfaceHighlight,
                true: colors.primaryMuted,
              }}
              thumbColor={notificationsEnabled ? colors.primary : colors.textTertiary}
            />
          </View>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Odaklanma Modu</Text>
              <Text style={styles.settingHint}>
                Çalışırken veya oyun oynarken bildirim sıklığını azaltır
              </Text>
            </View>
            <Switch
              value={focusModeEnabled}
              onValueChange={toggleFocusMode}
              trackColor={{
                false: colors.surfaceHighlight,
                true: colors.primaryMuted,
              }}
              thumbColor={focusModeEnabled ? colors.primary : colors.textTertiary}
            />
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.resetButton}
          onPress={handleResetOnboarding}
          activeOpacity={0.7}
        >
          <Text style={styles.resetText}>Profili Sıfırla</Text>
        </TouchableOpacity>
      </View>

      {/* Version */}
      <Text style={styles.version}>Hydra v1.0.7</Text>

      {/* ═══════════════════════════════════════════════════════════
          PHYSICAL EDIT MODAL
          ═══════════════════════════════════════════════════════════ */}
      <Modal
        visible={activeModal === 'physical'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={() => { Keyboard.dismiss(); setActiveModal(null); }}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
                <View style={styles.modalSheet}>
                  <View style={styles.modalHandle} />
                  <Text style={styles.modalTitle}>Fiziksel Bilgiler</Text>
                  <Text style={styles.modalSubTitle}>
                    Bu bilgiler günlük su hedefinizi yeniden hesaplamak için kullanılacaktır.
                  </Text>

                  {/* Gender */}
                  <Text style={styles.fieldLabel}>CİNSİYET</Text>
                  <View style={styles.genderRow}>
                    {genderOptions.map((opt) => (
                      <TouchableOpacity
                        key={opt.value}
                        style={[
                          styles.genderCard,
                          editGender === opt.value && styles.genderCardActive,
                        ]}
                        onPress={() => setEditGender(opt.value)}
                        activeOpacity={0.7}
                      >
                        <Text style={[
                          styles.genderText,
                          editGender === opt.value && styles.genderTextActive,
                        ]}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Numeric Fields */}
                  <View style={styles.fieldRow}>
                    <View style={styles.fieldCol}>
                      <Text style={styles.fieldLabel}>YAŞ</Text>
                      <TextInput
                        style={styles.fieldInput}
                        value={editAge}
                        onChangeText={setEditAge}
                        keyboardType="number-pad"
                        placeholder="—"
                        placeholderTextColor={colors.textTertiary}
                      />
                    </View>
                    <View style={styles.fieldCol}>
                      <Text style={styles.fieldLabel}>KİLO (kg)</Text>
                      <TextInput
                        style={styles.fieldInput}
                        value={editWeight}
                        onChangeText={setEditWeight}
                        keyboardType="decimal-pad"
                        placeholder="—"
                        placeholderTextColor={colors.textTertiary}
                      />
                    </View>
                    <View style={styles.fieldCol}>
                      <Text style={styles.fieldLabel}>BOY (cm)</Text>
                      <TextInput
                        style={styles.fieldInput}
                        value={editHeight}
                        onChangeText={setEditHeight}
                        keyboardType="number-pad"
                        placeholder="—"
                        placeholderTextColor={colors.textTertiary}
                      />
                    </View>
                  </View>

                  {/* Actions */}
                  <View style={styles.modalButtons}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => setActiveModal(null)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.cancelButtonText}>Vazgeç</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.saveButton}
                      onPress={savePhysical}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.saveButtonText}>Kaydet</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* ═══════════════════════════════════════════════════════════
          LIFESTYLE EDIT MODAL
          ═══════════════════════════════════════════════════════════ */}
      <Modal
        visible={activeModal === 'lifestyle'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setActiveModal(null)}
        >
          <View style={styles.modalSheetTall} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Yaşam Tarzı</Text>
            <Text style={styles.modalSubTitle}>
              Aktivite ve alışkanlık bilgilerinizi güncelleyin.
            </Text>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              {/* Activity Level */}
              <Text style={styles.fieldLabel}>AKTİVİTE SEVİYESİ</Text>
              {activityOptions.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.optionCard,
                    editActivity === opt.value && styles.optionCardActive,
                  ]}
                  onPress={() => setEditActivity(opt.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.optionLabel,
                    editActivity === opt.value && styles.optionLabelActive,
                  ]}>
                    {opt.label}
                  </Text>
                  <Text style={styles.optionDesc}>{opt.desc}</Text>
                </TouchableOpacity>
              ))}

              {/* Exercise Duration */}
              <Text style={styles.fieldLabel}>GÜNLÜK EGZERSİZ SÜRESİ</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
                {exerciseOptions.map((mins) => (
                  <TouchableOpacity
                    key={mins}
                    style={[
                      styles.chipButton,
                      editExercise === mins && styles.chipButtonActive,
                    ]}
                    onPress={() => setEditExercise(mins)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.chipText,
                      editExercise === mins && styles.chipTextActive,
                    ]}>
                      {mins === 0 ? 'Yok' : `${mins} dk`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Sweat Level */}
              <Text style={styles.fieldLabel}>TERLEME SEVİYESİ</Text>
              <View style={styles.genderRow}>
                {sweatOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.genderCard,
                      editSweat === opt.value && styles.genderCardActive,
                    ]}
                    onPress={() => setEditSweat(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.genderText,
                      editSweat === opt.value && styles.genderTextActive,
                    ]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Caffeine */}
              <Text style={styles.fieldLabel}>GÜNLÜK KAFEİN (fincan)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
                {caffeineOptions.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.chipButton,
                      editCaffeine === c && styles.chipButtonActive,
                    ]}
                    onPress={() => setEditCaffeine(c)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.chipText,
                      editCaffeine === c && styles.chipTextActive,
                    ]}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={{ height: 20 }} />
            </ScrollView>

            {/* Actions */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setActiveModal(null)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>Vazgeç</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveLifestyle}
                activeOpacity={0.8}
              >
                <Text style={styles.saveButtonText}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ═══════════════════════════════════════════════════════════
          CITY EDIT MODAL
          ═══════════════════════════════════════════════════════════ */}
      <Modal
        visible={activeModal === 'city'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={() => { Keyboard.dismiss(); setActiveModal(null); }}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
                <View style={styles.modalSheet}>
                  <View style={styles.modalHandle} />
                  <Text style={styles.modalTitle}>Şehrinizi Değiştirin</Text>
                  <Text style={styles.modalSubTitle}>
                    İklim, hidrasyon ihtiyacınızı doğrudan etkiler.
                  </Text>

                  {/* Custom input */}
                  <Text style={styles.fieldLabel}>ŞEHRİNİZİ YAZIN</Text>
                  <TextInput
                    style={styles.cityInput}
                    value={editCustomCity}
                    onChangeText={(text) => {
                      setEditCustomCity(text);
                      setEditCity('');
                    }}
                    placeholder="Şehir adı..."
                    placeholderTextColor={colors.textTertiary}
                  />

                  {/* Popular Cities */}
                  <Text style={styles.fieldLabel}>POPÜLER ŞEHİRLER</Text>
                  <View style={styles.cityGrid}>
                    {popularCities.map((c) => (
                      <TouchableOpacity
                        key={c}
                        style={[
                          styles.cityChip,
                          (editCity === c || (editCustomCity === '' && editCity === c)) && styles.cityChipActive,
                        ]}
                        onPress={() => {
                          setEditCity(c);
                          setEditCustomCity('');
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={[
                          styles.cityChipText,
                          (editCity === c) && styles.cityChipTextActive,
                        ]}>
                          {c}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Actions */}
                  <View style={styles.modalButtons}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => setActiveModal(null)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.cancelButtonText}>Vazgeç</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.saveButton,
                        !(editCity || editCustomCity) && styles.saveButtonDisabled,
                      ]}
                      onPress={saveCity}
                      activeOpacity={0.8}
                      disabled={!(editCity || editCustomCity)}
                    >
                      <Text style={styles.saveButtonText}>Kaydet</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* ═══════════════════════════════════════════════════════════
          SLEEP EDIT MODAL
          ═══════════════════════════════════════════════════════════ */}
      <Modal
        visible={activeModal === 'sleep'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setActiveModal(null)}
        >
          <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Uyku Saatlerini Düzenle</Text>
            <Text style={styles.modalSubTitle}>
              Hidrasyon çizelgeniz uyku saatlerinize göre kronobiyolojik olarak yeniden hesaplanacaktır.
            </Text>

            {/* WAKE UP TIME */}
            <Text style={styles.pickerSectionLabel}>☀️ Uyanma Saati</Text>
            
            {/* Hours list */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourScroll}>
              {['05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '00', '01', '02', '03', '04'].map((h) => {
                const isSelected = wakeHour === h;
                return (
                  <TouchableOpacity
                    key={h}
                    style={[styles.hourChip, isSelected && styles.hourChipSelected]}
                    onPress={() => setWakeHour(h)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.hourText, isSelected && styles.hourTextSelected]}>{h}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Minutes list */}
            <View style={styles.minuteRow}>
              {['00', '15', '30', '45'].map((m) => {
                const isSelected = wakeMin === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.minuteChip, isSelected && styles.minuteChipSelected]}
                    onPress={() => setWakeMin(m)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.minuteText, isSelected && styles.minuteTextSelected]}>{m}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.divider} />

            {/* BED TIME */}
            <Text style={styles.pickerSectionLabel}>🌙 Yatma Saati</Text>
            
            {/* Hours list */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourScroll}>
              {['20', '21', '22', '23', '00', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19'].map((h) => {
                const isSelected = bedHour === h;
                return (
                  <TouchableOpacity
                    key={h}
                    style={[styles.hourChip, isSelected && styles.hourChipSelected]}
                    onPress={() => setBedHour(h)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.hourText, isSelected && styles.hourTextSelected]}>{h}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Minutes list */}
            <View style={styles.minuteRow}>
              {['00', '15', '30', '45'].map((m) => {
                const isSelected = bedMin === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.minuteChip, isSelected && styles.minuteChipSelected]}
                    onPress={() => setBedMin(m)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.minuteText, isSelected && styles.minuteTextSelected]}>{m}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Actions */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setActiveModal(null)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>Vazgeç</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveSleep}
                activeOpacity={0.8}
              >
                <Text style={styles.saveButtonText}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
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
  section: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingLabel: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  settingValue: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
  },
  editArrow: {
    fontSize: 20,
    color: colors.textTertiary,
    fontWeight: typography.weights.medium as any,
  },
  settingHint: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: 4,
    lineHeight: 16,
  },
  resetButton: {
    backgroundColor: colors.errorMuted,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(242, 139, 130, 0.1)',
  },
  resetText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.error,
    fontWeight: typography.weights.medium as any,
  },
  version: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.md,
  },

  // ── Modal Common ──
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
    borderColor: colors.border,
  },
  modalSheetTall: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '85%',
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
    letterSpacing: -0.3,
  },
  modalSubTitle: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.lg,
    lineHeight: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  cancelButton: {
    flex: 1,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
  },
  cancelButtonText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
  },
  saveButton: {
    flex: 1,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  saveButtonDisabled: {
    opacity: 0.4,
    shadowOpacity: 0,
  },
  saveButtonText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textInverse,
    fontWeight: typography.weights.bold as any,
  },

  // ── Physical Modal ──
  fieldLabel: {
    fontFamily: typography.family.primary,
    fontSize: 10,
    color: colors.textTertiary,
    letterSpacing: 2,
    fontWeight: typography.weights.semiBold as any,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  genderRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  genderCard: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  genderCardActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  genderText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  genderTextActive: {
    color: colors.primary,
    fontWeight: typography.weights.bold as any,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  fieldCol: {
    flex: 1,
  },
  fieldInput: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h3,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as any,
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    textAlign: 'center',
  },

  // ── Lifestyle Modal ──
  optionCard: {
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  optionCardActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  optionLabel: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
    marginBottom: 2,
  },
  optionLabelActive: {
    color: colors.primary,
    fontWeight: typography.weights.bold as any,
  },
  optionDesc: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
  },
  chipButton: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.xs,
  },
  chipButtonActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: typography.weights.bold as any,
  },

  // ── City Modal ──
  cityInput: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  cityChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cityChipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  cityChipText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  cityChipTextActive: {
    color: colors.primary,
    fontWeight: typography.weights.bold as any,
  },

  // ── Sleep Modal ──
  pickerSectionLabel: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.caption,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as any,
    marginBottom: spacing.sm,
  },
  hourScroll: {
    flexGrow: 0,
    marginBottom: spacing.sm,
  },
  hourChip: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.xs,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
  },
  hourChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  hourText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium as any,
  },
  hourTextSelected: {
    color: colors.textInverse,
    fontWeight: typography.weights.bold as any,
  },
  minuteRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  minuteChip: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
  },
  minuteChipSelected: {
    backgroundColor: colors.primaryMuted,
    borderColor: 'rgba(27, 96, 209, 0.2)',
  },
  minuteText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
  },
  minuteTextSelected: {
    color: colors.primary,
    fontWeight: typography.weights.bold as any,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
});
