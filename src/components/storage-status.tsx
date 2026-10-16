import React, { useState, useSyncExternalStore } from 'react';
import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { storageHealth } from '../db/storage';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { spacing } from '../design-system/theme/spacing';

export function useStorageHealth() {
  return useSyncExternalStore(storageHealth.subscribe, storageHealth.getSnapshot, storageHealth.getSnapshot);
}
export function StorageStatus({ blocking, retryReads }: { blocking: boolean; retryReads: () => Promise<void> }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const issues = useStorageHealth();
  if (!Object.keys(issues).length) return null;
  const retry = async () => {
    if (busy) return;
    setBusy(true);
    try { if (blocking) await retryReads(); else await storageHealth.retry(); }
    catch { /* Keep the error visible; never reset unread user data. */ }
    finally { setBusy(false); }
  };
  return <SafeAreaView edges={['top']} style={blocking ? { flex: 1, justifyContent: 'center', backgroundColor: colors.background } : { backgroundColor: colors.surface }}>
    <View accessibilityRole="alert" style={{ padding: spacing.md, gap: spacing.sm }}>
      <Text selectable style={{ color: colors.error }}>{t(blocking ? 'Kayıtlarınız okunamadı. Verileriniz sıfırlanmadı.' : 'Son değişiklikler cihazınıza kaydedilemedi.')}</Text>
      <Pressable accessibilityRole="button" disabled={busy} onPress={retry} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: colors.primary }}>{t(busy ? 'Deneniyor…' : 'Tekrar dene')}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}
