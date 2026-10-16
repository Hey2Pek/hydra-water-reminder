import { useTranslation, useLanguageStore } from "../../i18n";
import React, { useState } from 'react';
import { CaretRight } from 'phosphor-react-native';
import Constants from 'expo-constants';
import { useDurableSave } from '../../components/use-durable-save';
import { WeatherAttribution } from '../../components/weather-attribution';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Switch, Alert, Modal,
  TextInput, TouchableWithoutFeedback,
  Animated, PanResponder, Dimensions, ActivityIndicator,
  Linking,
} from 'react-native';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { AdaptiveGlassSurface, useLiquidGlass, useGlassScrollPadding } from '../../components/ui/liquid-glass';
import { useAppStore, flushAppStore, Gender, ActivityLevel, NotificationFrequency } from '../../store/useAppStore';
import { useRouter } from 'expo-router';
import { validatePhysicalProfile } from '../../core/profile-validation';
import { NotificationManager } from '../../core/notifications/notificationManager';
import {
  requestAndSyncAutomaticLocation,
  syncManualCity,
} from '../../core/location/locationService';
import {
  disableBackgroundLocationTracking,
} from '../../core/location/locationTasks';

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
  { label: 'Az Aktif', desc: 'Kısa yürüyüşler, çoğunlukla oturarak geçen gün', value: 'light' },
  { label: 'Orta Aktif', desc: 'Sık ayakta kalma ve hareketli günlük rutin', value: 'moderate' },
  { label: 'Çok Aktif', desc: 'Uzun yürüyüşler veya fiziksel iş', value: 'active' },
  { label: 'Süper Aktif', desc: 'Günün büyük bölümünde yoğun fiziksel hareket', value: 'very_active' },
];

const popularCities = [
  'İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Londra',
  'New York', 'Berlin', 'Tokyo', 'Dubai', 'Paris',
];

export default function SettingsScreen() {
  const glass = useLiquidGlass();
  const glassBottomPadding = useGlassScrollPadding();
  const { t, language } = useTranslation();
  const router = useRouter();
  const languagePreference = useLanguageStore((state) => state.preference);
  const {
    userProfile, dailyGoal, baseGoal, focusModeEnabled, toggleFocusMode,
    notificationsEnabled, setNotificationsEnabled,
    notificationFrequency, customNotificationInterval, setNotificationFrequency,
    resetAll, updateProfile,
    todayExerciseLogs,
    locationMode,
    weatherTemp, weatherHumidity, weatherApparentTemp,
    setLocationMode, disableLocationAdaptation,
  } = useAppStore();

  const [activeModal, setActiveModal] = useState<null | 'editProfile' | 'editLifestyle' | 'editFrequency'>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [notificationBusy, setNotificationBusy] = useState(false);
  const handleNotificationToggle = async (enabled: boolean) => {
    if (!enabled) { setNotificationsEnabled(false); return; }
    if (notificationBusy) return;
    setNotificationBusy(true);
    try {
      const granted = await NotificationManager.requestPermissions();
      setNotificationsEnabled(granted);
      if (!granted) Alert.alert(t('Bildirim izni gerekli'), t('Hatırlatmaları açmak için cihaz ayarlarından Hydra bildirimlerine izin verin.'), [
        { text: t('İptal'), style: 'cancel' },
        { text: t('Ayarları Aç'), onPress: () => { Linking.openSettings().catch(() => {}); } },
      ]);
    } finally { setNotificationBusy(false); }
  };

  // ─── Swipe-down-to-close ────────────────────────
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
          // Yeterince aşağı sürüklendi → kapat
          Animated.timing(panY, {
            toValue: Dimensions.get('window').height,
            duration: 250,
            useNativeDriver: true,
          }).start(() => {
            setActiveModal(null);
            panY.setValue(0);
          });
        } else {
          // Geri döndür
          Animated.spring(panY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 8,
          }).start();
        }
      },
    })
  );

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
  const [profileSaveAttempted, setProfileSaveAttempted] = useState(false);
  const physicalValidation = validatePhysicalProfile({
    age: editAge, weight: editWeight, height: editHeight, gender: editGender,
  });
  
  const [editActivity, setEditActivity] = useState<ActivityLevel>('moderate');


  
  const [editCity, setEditCity] = useState('');
  const [editCustomCity, setEditCustomCity] = useState('');
  
  const [wakeHour, setWakeHour] = useState('07');
  const [wakeMin, setWakeMin] = useState('00');
  const [bedHour, setBedHour] = useState('23');
  const [bedMin, setBedMin] = useState('00');

  const [editFreq, setEditFreq] = useState<NotificationFrequency>('normal');
  const [editCustomHour, setEditCustomHour] = useState('01');
  const [editCustomMin, setEditCustomMin] = useState('30');

  const closeModal = () => {
    panY.setValue(0);
    setActiveModal(null);
  };

  const openEditProfile = () => {
    setProfileSaveAttempted(false);
    // Populate physical only
    setEditAge(userProfile.age?.toString() ?? '');
    setEditWeight(userProfile.weight?.toString() ?? '');
    setEditHeight(userProfile.height?.toString() ?? '');
    setEditGender(userProfile.gender);
    panY.setValue(0);
    setActiveModal('editProfile');
  };

  const openEditLifestyle = () => {
    // Populate lifestyle
    setEditActivity(userProfile.activityLevel);



    // Populate city
    setEditCity(userProfile.city);
    setEditCustomCity(userProfile.city && !popularCities.includes(userProfile.city) ? userProfile.city : '');

    // Populate sleep
    const [wH, wM] = (userProfile.wakeUpTime || '07:00').split(':');
    const [bH, bM] = (userProfile.bedTime || '23:00').split(':');
    setWakeHour(wH); setWakeMin(wM);
    setBedHour(bH); setBedMin(bM);
    panY.setValue(0);
    setActiveModal('editLifestyle');
  };

  const openEditFrequency = () => {
    setEditFreq(notificationFrequency);

    const h = Math.floor(customNotificationInterval);
    const m = Math.round((customNotificationInterval - h) * 60);
    setEditCustomHour(String(h).padStart(2, '0'));
    setEditCustomMin(String(m).padStart(2, '0'));

    panY.setValue(0);
    setActiveModal('editFrequency');
  };

  const profileSave = useDurableSave(closeModal);
  const frequencySave = useDurableSave(closeModal);
  const [saveError, setSaveError] = useState(false);
  const [savingLifestyle, setSavingLifestyle] = useState(false);

  const savePhysicalProfile = () => {
    setProfileSaveAttempted(true);
    if (!physicalValidation.valid) return;
    const updates = physicalValidation.values;

    return profileSave.save(() => updateProfile(updates));
  };

  const saveLifestyleProfile = async () => {
    if (savingLifestyle) return;
    setSavingLifestyle(true); setSaveError(false);
    try {
    const selectedCity = editCity || editCustomCity;
    const cityChanged = Boolean(selectedCity && selectedCity !== userProfile.city);
    const updates = {
      activityLevel: editActivity,

      city: selectedCity,
      wakeUpTime: `${clampHour(wakeHour)}:${clampMin(wakeMin)}`,
      bedTime: `${clampHour(bedHour)}:${clampMin(bedMin)}`,
    };
    
    updateProfile(updates);
    
    if (cityChanged) {
      setLocationBusy(true);
      try {
        try {
          await disableBackgroundLocationTracking();
        } catch {
          // Continue with manual mode; persisted background consent is already revoked.
        }
        await syncManualCity(selectedCity);
        setLocationMessage("Şehir ve hava bilgisi güncellendi.");
      } catch {
        setLocationMode('manual');
        setLocationMessage("Şehir kaydedildi; hava verisi bağlantı geldiğinde yenilenecek.");
      } finally {
        setLocationBusy(false);
      }
    }
    
    await flushAppStore(); closeModal();
    } catch { setSaveError(true); } finally { setSavingLifestyle(false); }
  };

  const handleLocationRefresh = async () => {
    setLocationBusy(true);
    setLocationMessage('');
    try {
      const result = await requestAndSyncAutomaticLocation();
      if (result.status === 'synced') {
        setLocationMessage("Konum ve hava bilgisi güncellendi.");
      } else {
        setLocationMessage("Konum izni veya konum servisleri kullanılamıyor.");
      }
    } catch {
      setLocationMessage("Konum ya da hava verisi güncellenemedi.");
    } finally {
      setLocationBusy(false);
    }
  };

  const handleDisableLocation = async () => {
    setLocationBusy(true);
    try {
      await disableBackgroundLocationTracking();
      setLocationMessage("Konum ve hava bilgisi kapatıldı; saklanan yaklaşık konum silindi.");
    } catch {
      setLocationMessage("Hava bilgisi kapatıldı. Eski arka plan görevlerinin temizliği cihazda tekrar denenecek.");
    } finally {
      disableLocationAdaptation();
      setLocationBusy(false);
    }
  };

  const saveFrequency = () => {
    let customVal = 1.5;
    if (editFreq === 'custom') {
      const h = Number(clampHour(editCustomHour));
      const m = Number(clampMin(editCustomMin));
      customVal = h + m / 60;
      if (customVal < 0.25) customVal = 0.25; // min 15 minutes
    }
    return frequencySave.save(() => setNotificationFrequency(editFreq, editFreq === 'custom' ? customVal : undefined));
  };

  const handleResetOnboarding = () => {
    Alert.alert(
      t("Sıfırla"),
      t("Tüm verilerinizi (su kayıtları dahil) silmek ister misiniz?"),
      [
        { text: t("İptal"), style: 'cancel' },
        {
          text: t("Her Şeyi Sıfırla"),
          style: 'destructive',
          onPress: async () => {
            try {
              try { await disableBackgroundLocationTracking(); } catch { /* Consent is cleared locally below. */ }
              resetAll();
              await flushAppStore();
            } catch { setSaveError(true); }
          },
        },
      ]
    );
  };

  const activityLabels: Record<string, string> = {
    sedentary: t("Hareketsiz"),
    light: t("Az Aktif"),
    moderate: t("Orta Aktif"),
    active: t("Çok Aktif"),
    very_active: t("Süper Aktif"),
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.container, glassBottomPadding !== undefined && { paddingBottom: glassBottomPadding }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>{t("Ayarlar")}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{t('UYGULAMA DİLİ')}</Text>
        <View style={styles.card}>
          <TouchableOpacity
            testID="language-settings-row"
            accessibilityRole="button"
            accessibilityLabel={t('Uygulama Dili')}
            onPress={() => router.push('/language')}
            activeOpacity={0.7}
            style={[styles.settingRow, { borderBottomWidth: 0, minHeight: 72, gap: 16 }]}
          >
            <Text style={[styles.settingLabel, { flexShrink: 0 }]}>{t('Dil')}</Text>
            <View style={[styles.settingRight, { flex: 1, justifyContent: 'flex-end', gap: 10 }]}>
              <Text numberOfLines={1} style={[styles.settingValue, { flexShrink: 1 }]}>
                {languagePreference === 'system'
                  ? `${t('Otomatik')} · ${language === 'tr' ? 'Türkçe' : 'English'}`
                  : languagePreference === 'tr' ? 'Türkçe' : 'English'}
              </Text>
              <CaretRight size={18} color={colors.textTertiary} />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Profile Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>{t("PROFİL")}</Text>
          <TouchableOpacity onPress={openEditProfile} activeOpacity={0.6} style={styles.editLink}>
            <Text style={styles.editLinkText}>{t("Düzenle")}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          <SettingRow label={t("Cinsiyet")} value={userProfile.gender === 'male' ? t("Erkek") : userProfile.gender === 'female' ? t("Kadın") : userProfile.gender === 'other' ? t("Diğer") : '—'} />
          <SettingRow label={t("Yaş")} value={userProfile.age ? t("{0} yaş", { 0: userProfile.age }) : '—'} />
          <SettingRow label={t("Kilo")} value={userProfile.weight ? `${userProfile.weight} kg` : '—'} />
          <SettingRow label={t("Boy")} value={userProfile.height ? `${userProfile.height} cm` : '—'} />
        </View>
      </View>

      {/* Lifestyle Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>{t("YAŞAM TARZI")}</Text>
          <TouchableOpacity onPress={openEditLifestyle} activeOpacity={0.6} style={styles.editLink}>
            <Text style={styles.editLinkText}>{t("Düzenle")}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          <SettingRow label={t("Aktivite Seviyesi")} value={activityLabels[userProfile.activityLevel] ?? '—'} />


          <SettingRow label={t("Uyku")} value={`${userProfile.wakeUpTime} — ${userProfile.bedTime}`} />
        </View>
      </View>

      {/* Location & weather */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{t("KONUM & HAVA")}</Text>
        <View style={styles.card}>
          <SettingRow
            label={t("Konum Kaynağı")}
            value={locationMode === 'automatic' ? t("Otomatik") : locationMode === 'manual' ? t("Elle seçildi") : t("Kapalı")}
          />
          <SettingRow label={t("Şehir")} value={userProfile.city || '—'} />
          {weatherTemp !== null && (
            <SettingRow
              label={t("Güncel Hava")}
              value={t("{0}° · hissedilen {1}° · %{2}", { 0: weatherTemp, 1: weatherApparentTemp ?? weatherTemp, 2: weatherHumidity ?? 0 })}
            />
          )}
          {weatherTemp !== null && <View style={{ paddingHorizontal: spacing.md }}><WeatherAttribution /></View>}
          <Text style={[styles.settingHint, { padding: spacing.md }]}>{t('Hava bilgisi isteğe bağlıdır.')}</Text>
          <TouchableOpacity
            style={[styles.settingRow, locationMode === 'off' && { borderBottomWidth: 0 }]}
            onPress={handleLocationRefresh}
            disabled={locationBusy}
            activeOpacity={0.7}
          >
            <Text style={styles.settingLabel}>{t("Konumumu Kullan / Yenile")}</Text>
            {locationBusy ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.editArrow}>›</Text>}
          </TouchableOpacity>
          {locationMode !== 'off' && (
            <TouchableOpacity
              style={[styles.settingRow, { borderBottomWidth: 0 }]}
              onPress={handleDisableLocation}
              disabled={locationBusy}
              activeOpacity={0.7}
            >
              <Text style={[styles.settingLabel, { color: colors.warning }]}>{t("Hava Bilgisini Kapat")}</Text>
              <Text style={styles.editArrow}>›</Text>
            </TouchableOpacity>
          )}
        </View>
        {locationMessage ? <Text selectable style={styles.locationMessage}>{t(locationMessage)}</Text> : null}
      </View>

      {/* Hydration Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{t("HİDRASYON")}</Text>
        <View style={styles.card}>
          <SettingRow label={t("Günlük Su Hedefi")} value={dailyGoal > 0 ? `${dailyGoal} ml` : t("Hedefsiz izleme")} />
          {dailyGoal > baseGoal && <Text style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.sm, color: colors.textSecondary }}>{t('+{0} ml egzersiz', { 0: dailyGoal - baseGoal })}</Text>}
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/water-goal')}>
            <Text style={styles.settingLabel}>{t("Hedefi Düzenle")}</Text><Text style={styles.editArrow}>›</Text>
          </TouchableOpacity>
          {todayExerciseLogs.length > 0 && (
            <SettingRow label={t("Bugünkü Egzersiz")} value={t("{0} dk", { 0: todayExerciseLogs.reduce((s, l) => s + l.durationMinutes, 0) })} />
          )}
          <TouchableOpacity
            style={[styles.settingRow, { borderBottomWidth: 0 }]}
            onPress={() => router.push('/engine-info')}
            activeOpacity={0.7}
          >
            <Text style={styles.settingLabel}>{t("Algoritma Nasıl Çalışır?")}</Text>
            <Text style={styles.editArrow}>›</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Modes */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{t("BİLDİRİMLER & MODLAR")}</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>{t("Su Hatırlatıcıları")}</Text>
              <Text style={styles.settingHint}>{t('Seçtiğiniz saatlerde hatırlatır; günlük hedef tamamlanınca o gün durur.')}</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={handleNotificationToggle}
              disabled={notificationBusy}
              trackColor={{ false: colors.surfaceHighlight, true: colors.primaryMuted }}
              thumbColor={notificationsEnabled ? colors.primary : colors.textTertiary}
            />
          </View>
          <TouchableOpacity style={styles.settingRow} onPress={openEditFrequency} activeOpacity={0.7} disabled={!notificationsEnabled}>
            <View style={{ flex: 1, opacity: notificationsEnabled ? 1 : 0.5 }}>
              <Text style={styles.settingLabel}>{t("Bildirim Sıklığı")}</Text>
              <Text style={styles.settingHint}>
                {notificationFrequency === 'low' ? t("Az (2 saatte bir)") :
                 notificationFrequency === 'normal' ? t("Normal (Saatte bir)") :
                 notificationFrequency === 'high' ? t("Çok (Yarım saatte bir)") :
                 t("Özel ({0} saatte bir)", { 0: customNotificationInterval })}
              </Text>
            </View>
            <Text style={[styles.editArrow, { opacity: notificationsEnabled ? 1 : 0.5 }]}>›</Text>
          </TouchableOpacity>
          <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>{t("Odaklanma Modu")}</Text>
              <Text style={styles.settingHint}>{t('Açıkken su hatırlatmalarını durdurur')}</Text>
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
      <Text style={[styles.settingHint, { marginTop: -spacing.md, marginBottom: spacing.lg }]}>
        {t('En fazla 64 yaklaşan hatırlatma planlanır. Plan uygulamayı açtığınızda yenilenir; günlerce açmazsanız planlanan hatırlatmalar sona erebilir.')}
      </Text>
      <View style={styles.section}>
        <TouchableOpacity style={styles.resetButton} onPress={handleResetOnboarding} activeOpacity={0.7}>
          <Text style={styles.resetText}>{t("Profili ve Verileri Sıfırla")}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}><TouchableOpacity style={[styles.settingRow, { borderBottomWidth: 0 }]} onPress={() => router.push('/privacy')}><Text style={styles.settingLabel}>{t('Gizlilik politikası')}</Text><Text style={styles.editArrow}>›</Text></TouchableOpacity></View>
      {(profileSave.failed || frequencySave.failed || saveError) && <Text accessibilityRole="alert" style={styles.profileError}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
      <Text style={styles.version}>Hydra v{Constants.expoConfig?.version ?? '1.1.1'}</Text>

      <Modal
        visible={activeModal === 'editProfile'}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={[styles.modalOverlay, glass && { backgroundColor: colors.glassOverlay }]}>
          <TouchableWithoutFeedback onPress={closeModal}>
            <View style={{ flex: 1 }} />
          </TouchableWithoutFeedback>
          <Animated.View style={[styles.modalSheet, glass && { backgroundColor: 'transparent', borderWidth: 0 }, { transform: [{ translateY: panY }] }]}>
            {glass && <AdaptiveGlassSurface pointerEvents="none" style={[StyleSheet.absoluteFill, { borderTopLeftRadius: 28, borderTopRightRadius: 28 }]} />}
            <View {...panResponder.panHandlers} style={styles.modalHandleArea}>
              <View style={styles.modalHandle} />
            </View>
            <Text style={styles.modalTitle}>{t("Fiziksel Bilgiler")}</Text>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: spacing.md }} contentContainerStyle={{ paddingBottom: 20 }}>

              <Text style={styles.fieldLabel}>{t("CİNSİYET")}</Text>
              <View style={styles.genderRow}>
                {genderOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.genderCard, editGender === opt.value && styles.genderCardActive]}
                    onPress={() => setEditGender(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.genderText, editGender === opt.value && styles.genderTextActive]}>
                      {t(opt.label)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.fieldRow}>
                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>{t("YAŞ")}</Text>
                  <TextInput style={styles.fieldInput} value={editAge} onChangeText={setEditAge} maxLength={3} keyboardType="number-pad" placeholder="—" placeholderTextColor={colors.textTertiary} />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>{t("KİLO (kg)")}</Text>
                  <TextInput style={styles.fieldInput} value={editWeight} onChangeText={setEditWeight} maxLength={6} keyboardType="decimal-pad" placeholder="—" placeholderTextColor={colors.textTertiary} />
                </View>
                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>{t("BOY (cm)")}</Text>
                  <TextInput style={styles.fieldInput} value={editHeight} onChangeText={setEditHeight} maxLength={3} keyboardType="number-pad" placeholder="—" placeholderTextColor={colors.textTertiary} />
                </View>
              </View>
            {profileSaveAttempted && Object.entries(physicalValidation.errors).map(([field, message]) =>
              message ? <Text key={field} accessibilityRole="alert" style={styles.profileError}>{t(message)}</Text> : null
            )}
            </ScrollView>

            {profileSave.failed && <Text accessibilityRole="alert" style={styles.profileError}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
            {/* Actions */}
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
                <Text style={styles.cancelButtonText}>{t("Vazgeç")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={savePhysicalProfile} disabled={profileSave.busy}>
                <Text style={styles.saveButtonText}>{t("Değişiklikleri Kaydet")}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* ═══════════════════════════════════════════════════════════
          EDIT LIFESTYLE MODAL
          ═══════════════════════════════════════════════════════════ */}
      <Modal
        visible={activeModal === 'editLifestyle'}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={[styles.modalOverlay, glass && { backgroundColor: colors.glassOverlay }]}>
          <TouchableWithoutFeedback onPress={closeModal}>
            <View style={{ flex: 0.1 }} />
          </TouchableWithoutFeedback>
          <Animated.View style={[styles.modalSheetFullscreen, glass && { backgroundColor: 'transparent', borderWidth: 0 }, { transform: [{ translateY: panY }] }]}>
            {glass && <AdaptiveGlassSurface pointerEvents="none" style={[StyleSheet.absoluteFill, { borderTopLeftRadius: 28, borderTopRightRadius: 28 }]} />}
            <View {...panResponder.panHandlers} style={styles.modalHandleArea}>
              <View style={styles.modalHandle} />
            </View>
            <Text style={styles.modalTitle}>{t("Yaşam Tarzı")}</Text>

            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1, marginTop: spacing.md }} contentContainerStyle={{ paddingBottom: 20 }} nestedScrollEnabled>

              {/* -- LIFESTYLE -- */}
              <Text style={styles.fieldLabel}>{t("AKTİVİTE SEVİYESİ")}</Text>
              {activityOptions.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.optionCard, editActivity === opt.value && styles.optionCardActive]}
                  onPress={() => setEditActivity(opt.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.optionLabel, editActivity === opt.value && styles.optionLabelActive]}>{t(opt.label)}</Text>
                  <Text style={styles.optionDesc}>{t(opt.desc)}</Text>
                </TouchableOpacity>
              ))}



              <View style={styles.divider} />

              {/* -- SLEEP -- */}
              <Text style={styles.groupLabel}>{t("UYKU SAATLERİ")}</Text>
              <View style={styles.timeInputRow}>
                <View style={styles.timeInputCol}>
                  <Text style={styles.fieldLabel}>{t("☀️ UYANMA SAATİ")}</Text>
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
                  <Text style={styles.fieldLabel}>{t("🌙 YATMA SAATİ")}</Text>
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
              <Text style={styles.groupLabel}>{t("LOKASYON")}</Text>
              <Text style={styles.fieldLabel}>{t("ŞEHİR (İklim verisi için)")}</Text>
              <TextInput
                style={styles.cityInput}
                value={editCustomCity}
                onChangeText={(text) => { setEditCustomCity(text); setEditCity(''); }}
                placeholder={t("Şehir adı...")}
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

            {saveError && <Text accessibilityRole="alert" style={styles.profileError}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
            {/* Actions */}
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
                <Text style={styles.cancelButtonText}>{t("Vazgeç")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveLifestyleProfile} disabled={savingLifestyle}>
                <Text style={styles.saveButtonText}>{t("Değişiklikleri Kaydet")}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Edit Frequency Modal */}
      <Modal
        visible={activeModal === 'editFrequency'}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={[styles.modalOverlay, glass && { backgroundColor: colors.glassOverlay }]}>
          <TouchableWithoutFeedback onPress={closeModal}>
            <View style={{ flex: 1 }} />
          </TouchableWithoutFeedback>
          <Animated.View style={[styles.modalSheet, glass && { backgroundColor: 'transparent', borderWidth: 0 }, { transform: [{ translateY: panY }] }]}>
            {glass && <AdaptiveGlassSurface pointerEvents="none" style={[StyleSheet.absoluteFill, { borderTopLeftRadius: 28, borderTopRightRadius: 28 }]} />}
            <View {...panResponder.panHandlers} style={styles.modalHandleArea}>
              <View style={styles.modalHandle} />
            </View>
            <Text style={styles.modalTitle}>{t("Bildirim Sıklığı")}</Text>

            <View style={{ marginTop: spacing.md }}>
              <TouchableOpacity
                style={[styles.optionCard, editFreq === 'low' && styles.optionCardActive, { flexDirection: 'row', alignItems: 'center' }]}
                onPress={() => setEditFreq('low')}
                activeOpacity={0.7}
              >
                <Text style={[styles.optionLabel, editFreq === 'low' && styles.optionLabelActive, { flex: 1, marginBottom: 0, fontSize: typography.sizes.body }]}>{t("Az")}</Text>
                <Text style={[styles.optionLabel, editFreq === 'low' && styles.optionLabelActive, { fontSize: 12, opacity: 0.7, marginBottom: 0 }]}>{t("2 saatte bir")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.optionCard, editFreq === 'normal' && styles.optionCardActive, { flexDirection: 'row', alignItems: 'center' }]}
                onPress={() => setEditFreq('normal')}
                activeOpacity={0.7}
              >
                <Text style={[styles.optionLabel, editFreq === 'normal' && styles.optionLabelActive, { flex: 1, marginBottom: 0, fontSize: typography.sizes.body }]}>{t("Normal")}</Text>
                <Text style={[styles.optionLabel, editFreq === 'normal' && styles.optionLabelActive, { fontSize: 12, opacity: 0.7, marginBottom: 0 }]}>{t("Saatte bir")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.optionCard, editFreq === 'high' && styles.optionCardActive, { flexDirection: 'row', alignItems: 'center' }]}
                onPress={() => setEditFreq('high')}
                activeOpacity={0.7}
              >
                <Text style={[styles.optionLabel, editFreq === 'high' && styles.optionLabelActive, { flex: 1, marginBottom: 0, fontSize: typography.sizes.body }]}>{t("Çok")}</Text>
                <Text style={[styles.optionLabel, editFreq === 'high' && styles.optionLabelActive, { fontSize: 12, opacity: 0.7, marginBottom: 0 }]}>{t("Yarım saatte bir")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.optionCard, editFreq === 'custom' && styles.optionCardActive, { flexDirection: 'row', alignItems: 'center' }]}
                onPress={() => setEditFreq('custom')}
                activeOpacity={0.7}
              >
                <Text style={[styles.optionLabel, editFreq === 'custom' && styles.optionLabelActive, { flex: 1, marginBottom: 0, fontSize: typography.sizes.body }]}>{t("Özel")}</Text>
                <Text style={[styles.optionLabel, editFreq === 'custom' && styles.optionLabelActive, { fontSize: 12, opacity: 0.7, marginBottom: 0 }]}>{t("Kendi aralığını seç")}</Text>
              </TouchableOpacity>

              {editFreq === 'custom' && (
                <View style={[styles.timeInputRow, { marginTop: spacing.sm, backgroundColor: colors.background, padding: spacing.md, borderRadius: 12, alignItems: 'center' }]}>
                  <Text style={[styles.fieldLabel, { marginBottom: 0, flex: 1 }]}>{t("SAAT ARALIĞI:")}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                    <TextInput
                      style={[styles.timeInput, { width: 50, paddingVertical: 10, fontSize: 18 }]}
                      value={editCustomHour}
                      onChangeText={(t) => setEditCustomHour(t.replace(/[^0-9]/g, '').slice(0, 2))}
                      onBlur={() => setEditCustomHour(clampHour(editCustomHour))}
                      placeholder="01"
                      placeholderTextColor={colors.textTertiary}
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                    <Text style={styles.timeColon}>:</Text>
                    <TextInput
                      style={[styles.timeInput, { width: 50, paddingVertical: 10, fontSize: 18 }]}
                      value={editCustomMin}
                      onChangeText={(t) => setEditCustomMin(t.replace(/[^0-9]/g, '').slice(0, 2))}
                      onBlur={() => setEditCustomMin(clampMin(editCustomMin))}
                      placeholder="30"
                      placeholderTextColor={colors.textTertiary}
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                  </View>
                </View>
              )}
            </View>

            {frequencySave.failed && <Text accessibilityRole="alert" style={styles.profileError}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
            <View style={[styles.modalButtons, { marginTop: spacing.xl }]}>
              <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
                <Text style={styles.cancelButtonText}>{t("Vazgeç")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveFrequency} disabled={frequencySave.busy}>
                <Text style={styles.saveButtonText}>{t("Kaydet")}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  profileError: {
    color: colors.error,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    marginTop: spacing.sm,
  },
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
  locationMessage: { fontFamily: typography.family.primary, fontSize: typography.sizes.caption, color: colors.primary, lineHeight: 19, marginTop: spacing.sm },
  
  resetButton: { backgroundColor: colors.errorMuted, borderRadius: 14, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(242, 139, 130, 0.1)' },
  resetText: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.error, fontWeight: typography.weights.medium as any },
  version: { fontFamily: typography.family.primary, fontSize: typography.sizes.caption, color: colors.textTertiary, textAlign: 'center', marginTop: spacing.md },

  // Modal Base
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, paddingBottom: spacing.xxl, maxHeight: '60%', borderWidth: 1, borderColor: colors.border },
  modalSheetFullscreen: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, paddingBottom: spacing.xxl, height: '90%', borderWidth: 1, borderColor: colors.border },
  modalHandleArea: { paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  modalHandle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.surfaceHighlight, alignSelf: 'center' },
  modalTitle: { fontFamily: typography.family.heading, fontSize: typography.sizes.h3, color: colors.textPrimary, fontWeight: typography.weights.semiBold as any, letterSpacing: -0.3, textAlign: 'center' },
  modalButtons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  cancelButton: { flex: 1, borderRadius: 14, height: 52, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.02)', borderWidth: 1, borderColor: 'rgba(0, 0, 0, 0.06)' },
  cancelButtonText: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.textSecondary },
  saveButton: { flex: 2, borderRadius: 14, height: 52, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary },
  saveButtonText: { fontFamily: typography.family.primary, fontSize: typography.sizes.body, color: colors.textInverse, fontWeight: typography.weights.bold as any },
  
  groupLabel: { fontFamily: typography.family.heading, fontSize: typography.sizes.h3, color: colors.textPrimary, fontWeight: typography.weights.bold as any, marginTop: spacing.lg, marginBottom: spacing.md },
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
