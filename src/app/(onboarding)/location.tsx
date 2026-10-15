import { useTranslation } from "../../i18n";
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../design-system/theme/colors';
import { typography } from '../../design-system/theme/typography';
import { spacing } from '../../design-system/theme/spacing';
import { useAppStore } from '../../store/useAppStore';
import {
  requestAndSyncAutomaticLocation,
  syncManualCity,
} from '../../core/location/locationService';
import {
  disableBackgroundLocationTracking,
} from '../../core/location/locationTasks';

type SyncState = 'idle' | 'loading' | 'success' | 'error';

export default function LocationScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const profile = useAppStore((state) => state.userProfile);
  const locationMode = useAppStore((state) => state.locationMode);
  const weatherTemp = useAppStore((state) => state.weatherTemp);
  const weatherHumidity = useAppStore((state) => state.weatherHumidity);
  const weatherApparentTemp = useAppStore((state) => state.weatherApparentTemp);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const setLocationMode = useAppStore((state) => state.setLocationMode);
  const disableLocationAdaptation = useAppStore((state) => state.disableLocationAdaptation);

  const [syncState, setSyncState] = useState<SyncState>(
    locationMode !== 'off' && profile.city ? 'success' : 'idle'
  );
  const [manualVisible, setManualVisible] = useState(locationMode === 'manual');
  const [manualCity, setManualCity] = useState(locationMode === 'manual' ? profile.city : '');
  const [message, setMessage] = useState('');

  const handleAutomaticLocation = async () => {
    setSyncState('loading');
    setMessage("Konumunuz ve saatlik hava tahmini hazırlanıyor…");
    try {
      const result = await requestAndSyncAutomaticLocation();
      if (result.status === 'permission-denied') {
        setSyncState('error');
        setManualVisible(true);
        setMessage("Konum izni verilmedi. Şehrinizi elle seçerek devam edebilirsiniz.");
        return;
      }
      if (result.status === 'services-disabled') {
        setSyncState('error');
        setManualVisible(true);
        setMessage("Konum servisleri kapalı. Açabilir veya şehrinizi elle girebilirsiniz.");
        return;
      }
      setSyncState('success');
      setManualVisible(false);
      setMessage("Konum yalnızca isteğe bağlı hava bilgisi için kullanılır; arka planda takip yapılmaz.");
    } catch {
      setSyncState('error');
      setManualVisible(true);
      setMessage("Konum veya hava verisi alınamadı. Şehrinizi elle seçebilirsiniz.");
    }
  };

  const handleManualCity = async () => {
    const city = manualCity.trim();
    if (city.length < 2) return;
    setSyncState('loading');
    setMessage("Şehir ve saatlik hava tahmini hazırlanıyor…");
    try {
      try {
        await disableBackgroundLocationTracking();
      } catch {
        // The consent flag is revoked even if native cleanup reports an error.
      }
      await syncManualCity(city);
      setSyncState('success');
      setMessage("Şehir elle seçildi. Hava durumu bu konuma göre güncellenecek.");
    } catch {
      // Offline onboarding should not be blocked. The root sync retries later.
      useAppStore.getState().setBackgroundLocationEnabled(false);
      updateProfile({ city });
      setLocationMode('manual');
      setSyncState('success');
      setMessage("Şehir kaydedildi. İnternet bağlantısı geldiğinde hava verisi yenilenecek.");
    }
  };

  const handleContinue = async () => {
    if (syncState !== 'success') {
      try {
        await disableBackgroundLocationTracking();
      } catch {
        // Consent is still revoked in the local store below.
      } finally {
        disableLocationAdaptation();
      }
    }
    router.push('/(onboarding)/generating');
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.container,
          { paddingTop: spacing.lg, paddingBottom: spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.step}>04 / 05</Text>
          <Text style={styles.title}>{t("Hava bilgisi ekleyelim mi?")}</Text>
          <Text style={styles.subtitle}>
            {t("Sıcaklık ve nem için isteğe bağlı bilgilendirme gösteririz. Konumdan kişisel sıvı kaybı veya ek su miktarı hesaplanmaz.")}</Text>
        </View>

        <View style={styles.locationCard}>
          <View style={styles.locationIcon}>
            <Text style={styles.locationEmoji}>⌖</Text>
          </View>
          <View style={styles.locationContent}>
            <Text style={styles.locationTitle}>
              {syncState === 'success' && profile.city ? profile.city : t("Mevcut konum")}
            </Text>
            {syncState === 'success' && weatherTemp !== null ? (
              <Text style={styles.locationDetail}>
                {t('{0}° · hissedilen {1}° · %{2}', { 0: weatherTemp, 1: weatherApparentTemp ?? weatherTemp, 2: weatherHumidity ?? 0 })}
              </Text>
            ) : (
              <Text style={styles.locationDetail}>{t("Yaklaşık konum yeterlidir; hassas konum geçmişi saklanmaz.")}</Text>
            )}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, syncState === 'loading' && styles.buttonDisabled]}
          onPress={handleAutomaticLocation}
          disabled={syncState === 'loading'}
          activeOpacity={0.8}
        >
          {syncState === 'loading' ? (
            <ActivityIndicator color={colors.textInverse} />
          ) : (
            <Text style={styles.primaryButtonText}>
              {locationMode === 'automatic' ? t("Konumu Yenile") : t("Konumumu Kullan")}
            </Text>
          )}
        </TouchableOpacity>

        {message ? (
          <Text selectable style={[styles.message, syncState === 'error' && styles.errorMessage]}>
            {t(message)}
          </Text>
        ) : null}

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>{t("veya")}</Text>
          <View style={styles.divider} />
        </View>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => setManualVisible((visible) => !visible)}
          activeOpacity={0.75}
        >
          <Text style={styles.secondaryButtonText}>{t("Şehri Elle Seç")}</Text>
        </TouchableOpacity>

        {manualVisible && (
          <View style={styles.manualCard}>
            <Text style={styles.fieldLabel}>{t("ŞEHİR")}</Text>
            <View style={styles.manualRow}>
              <TextInput
                style={styles.input}
                value={manualCity}
                onChangeText={setManualCity}
                placeholder={t("Örn. Bursa")}
                placeholderTextColor={colors.textTertiary}
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleManualCity}
              />
              <TouchableOpacity
                style={[styles.saveCityButton, manualCity.trim().length < 2 && styles.buttonDisabled]}
                onPress={handleManualCity}
                disabled={manualCity.trim().length < 2 || syncState === 'loading'}
              >
                <Text style={styles.saveCityText}>{t("Kullan")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>{t("Kontrol sizde")}</Text>
          <Text style={styles.infoText}>
            {t("Konum izni zorunlu değildir. Şehir seçebilir veya hava bilgisi olmadan devam edebilirsiniz.")}</Text>
        </View>

        <TouchableOpacity
          style={[
            styles.continueButton,
            (syncState === 'loading') && styles.buttonDisabled,
          ]}
          onPress={handleContinue}
          disabled={syncState === 'loading'}
          activeOpacity={0.8}
        >
          <Text style={styles.continueButtonText}>
            {syncState === 'success' ? t("Devam Et") : t("Konum Olmadan Devam Et")}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flex: 1, backgroundColor: colors.background },
  container: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  header: { gap: spacing.sm, paddingBottom: spacing.sm },
  step: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.primary,
    letterSpacing: 2,
    fontWeight: typography.weights.medium as never,
  },
  title: {
    fontFamily: typography.family.heading,
    fontSize: typography.sizes.h1,
    color: colors.textPrimary,
    fontWeight: typography.weights.bold as never,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderCurve: 'continuous',
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationEmoji: { fontSize: 28, color: colors.primary },
  locationContent: { flex: 1, gap: 4 },
  locationTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as never,
  },
  locationDetail: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    lineHeight: 19,
    fontVariant: ['tabular-nums'],
  },
  primaryButton: {
    minHeight: 56,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 14px rgba(32, 138, 239, 0.24)',
  },
  primaryButtonText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textInverse,
    fontWeight: typography.weights.bold as never,
  },
  buttonDisabled: { opacity: 0.45 },
  backgroundCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backgroundCopy: { flex: 1, gap: 5 },
  backgroundTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontWeight: typography.weights.semiBold as never,
  },
  backgroundText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    lineHeight: 19,
  },
  message: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.secondary,
    lineHeight: 20,
  },
  errorMessage: { color: colors.warning },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  divider: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dividerText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
  },
  secondaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  secondaryButtonText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium as never,
  },
  manualCard: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldLabel: {
    fontFamily: typography.family.primary,
    fontSize: 11,
    color: colors.textTertiary,
    letterSpacing: 1.5,
    fontWeight: typography.weights.semiBold as never,
  },
  manualRow: { flexDirection: 'row', gap: spacing.sm },
  input: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderRadius: 13,
    borderCurve: 'continuous',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
  },
  saveCityButton: {
    paddingHorizontal: spacing.lg,
    borderRadius: 13,
    borderCurve: 'continuous',
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveCityText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.primary,
    fontWeight: typography.weights.bold as never,
  },
  infoCard: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: colors.primaryMuted,
  },
  infoTitle: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.primary,
    fontWeight: typography.weights.semiBold as never,
  },
  infoText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  continueButton: { alignItems: 'center', paddingVertical: spacing.md },
  continueButtonText: {
    fontFamily: typography.family.primary,
    fontSize: typography.sizes.body,
    color: colors.primary,
    fontWeight: typography.weights.semiBold as never,
  },
});
