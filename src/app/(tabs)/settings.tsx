import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Switch, Alert, Modal,
} from 'react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import { useRouter } from 'expo-router';

interface SettingRowProps {
  label: string;
  value?: string;
  onPress?: () => void;
}

function SettingRow({ label, value, onPress }: SettingRowProps) {
  return (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      <Text style={styles.settingLabel}>{label}</Text>
      {value && <Text style={styles.settingValue}>{value}</Text>}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const {
    userProfile, dailyGoal, baseGoal, focusModeEnabled, toggleFocusMode,
    notificationsEnabled, toggleNotifications,
    setOnboarded, resetAll, updateProfile,
    todayBeverageLogs, todayExerciseLogs,
  } = useAppStore();

  const [showSleepModal, setShowSleepModal] = useState(false);
  const [wakeHour, setWakeHour] = useState(userProfile.wakeUpTime ? userProfile.wakeUpTime.split(':')[0] : '07');
  const [wakeMin, setWakeMin] = useState(userProfile.wakeUpTime ? userProfile.wakeUpTime.split(':')[1] : '00');
  const [bedHour, setBedHour] = useState(userProfile.bedTime ? userProfile.bedTime.split(':')[0] : '23');
  const [bedMin, setBedMin] = useState(userProfile.bedTime ? userProfile.bedTime.split(':')[1] : '00');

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
          />
          <SettingRow label="Yaş" value={userProfile.age ? `${userProfile.age} yaş` : '—'} />
          <SettingRow label="Kilo" value={userProfile.weight ? `${userProfile.weight} kg` : '—'} />
          <SettingRow label="Boy" value={userProfile.height ? `${userProfile.height} cm` : '—'} />
        </View>
      </View>

      {/* Lifestyle Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>YAŞAM TARZI</Text>
        <View style={styles.card}>
          <SettingRow
            label="Aktivite Seviyesi"
            value={activityLabels[userProfile.activityLevel] ?? '—'}
          />
          <SettingRow
            label="Egzersiz"
            value={`${userProfile.exerciseDuration} dk/gün`}
          />
          <SettingRow
            label="Kafein"
            value={`${userProfile.caffeineIntake} fincan/gün`}
          />
          <SettingRow
            label="Uyku"
            value={`${userProfile.wakeUpTime} — ${userProfile.bedTime}`}
            onPress={() => {
              setWakeHour(userProfile.wakeUpTime ? userProfile.wakeUpTime.split(':')[0] : '07');
              setWakeMin(userProfile.wakeUpTime ? userProfile.wakeUpTime.split(':')[1] : '00');
              setBedHour(userProfile.bedTime ? userProfile.bedTime.split(':')[0] : '23');
              setBedMin(userProfile.bedTime ? userProfile.bedTime.split(':')[1] : '00');
              setShowSleepModal(true);
            }}
          />
          <SettingRow
            label="Şehir"
            value={userProfile.city || '—'}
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
      <Text style={styles.version}>Hydra v1.0.1</Text>

      {/* Sleep Edit Modal */}
      <Modal
        visible={showSleepModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSleepModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSleepModal(false)}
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
                onPress={() => setShowSleepModal(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>Vazgeç</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={() => {
                  updateProfile({
                    wakeUpTime: `${wakeHour}:${wakeMin}`,
                    bedTime: `${bedHour}:${bedMin}`,
                  });
                  setShowSleepModal(false);
                }}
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
  settingValue: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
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
  saveButtonText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textInverse,
    fontWeight: typography.weights.bold as any,
  },
});
