import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Host, Column, Row, Button, TextInput, useNativeState } from '@expo/ui';
import { BEVERAGE_CATALOG, type BeverageType } from '../core/beverageCatalog';
import { parseDrinkAmount } from '../core/fluid-intake';
import { useTranslation } from '../i18n';
import { colors } from '../design-system/theme/colors';
import { typography } from '../design-system/theme/typography';
import { spacing } from '../design-system/theme/spacing';

export function BeverageEntry({ onAdd }: { onAdd: (drink: BeverageType, amountMl: number) => void }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<BeverageType | null>(null);
  const [draft, setDraft] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [formWidth, setFormWidth] = useState<number | undefined>(undefined);
  const nativeDraft = useNativeState('');
  const amount = parseDrinkAmount(draft);
  const select = (drink: BeverageType) => {
    setSelected(drink);
    const initial = String(drink.defaultServingMl);
    // Expo's ObservableState intentionally uses mutable .value (not React state).
    // eslint-disable-next-line react-hooks/immutability
    nativeDraft.value = initial;
    setDraft(initial);
    setAttempted(false);
  };
  const submit = () => {
    setAttempted(true);
    if (selected && amount !== null) onAdd(selected, amount);
  };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>{t('İçecek Ekle')}</Text>
      <Text style={styles.note}>{t('Kahve, çay ve diğer alkolsüz içecekler hedefi yükseltmez; kaydettiğiniz miktar sıvı ilerlemenize eklenir. Besinlerdeki su dahil değildir.')}</Text>
      <Text style={styles.note}>{t('Sade kahve ve çay değerleri şekersiz hazırlama içindir. Şeker eklediyseniz şekerli seçeneği kullanın; etiket ve hazırlanışa göre değerler değişir.')}</Text>
      {selected ? (
        <View>
          <TouchableOpacity accessibilityRole="button" onPress={() => setSelected(null)} style={styles.back}>
            <Text style={styles.link}>{t('‹ İçecekleri göster')}</Text>
          </TouchableOpacity>
          <Text style={styles.name}>{selected.emoji} {t(selected.name)}</Text>
          <Text style={styles.note}>{t(selected.description)}</Text>
          <Text style={styles.label}>{t('İÇTİĞİNİZ MİKTAR (ml)')}</Text>
          <View onLayout={(event) => setFormWidth(event.nativeEvent.layout.width)}>
          <Host matchContents={{ vertical: true }} colorScheme="light" seedColor={colors.primary} style={{ width: '100%' }}>
            <Column spacing={12} style={{ width: formWidth }}>
              <TextInput
                testID="beverage-amount" value={nativeDraft} onChangeText={setDraft}
                keyboardType="decimal-pad" autoCorrect={false}
                placeholder={t('Miktar (ml)')} returnKeyType="done" onSubmitEditing={submit}
                style={{ width: formWidth, padding: 16, borderRadius: 16, backgroundColor: colors.surfaceHighlight }}
                textStyle={{ fontSize: 20, color: colors.textPrimary }}
              />
              <Row spacing={8}>
                {[0.5, 1, 2].map((factor) => {
                  const preset = selected.defaultServingMl * factor;
                  return <Button key={factor} variant="outlined" label={`${preset} ml`} onPress={() => {
                    nativeDraft.value = String(preset); setDraft(String(preset)); setAttempted(false);
                  }} />;
                })}
              </Row>
              <Button testID="beverage-submit" label={t('İçeceği Kaydet')} disabled={amount === null} onPress={submit}
                style={{ width: formWidth, paddingVertical: 12 }} />
            </Column>
          </Host>
          </View>
          {(attempted || draft.length > 0) && amount === null && (
            <Text selectable accessibilityRole="alert" style={styles.error}>{t('1–5000 ml arasında geçerli bir miktar girin.')}</Text>
          )}
          <Text selectable style={styles.note}>
            {selected.category === 'alcohol'
              ? t('Alkol yalnızca kaydedilir, sıvı ilerlemesine sayılmaz. Sıvı kaybını artırabilir; kişisel kayıp bilinmediğinden hedefe sabit bir miktar eklenmez. Su içmek alkolün etkilerini gidermez.')
              : t('Kaydedilen hacim ilerlemenize eklenir; bu değer vücudunuzda tutulan suyun ölçümü değildir.')}
          </Text>
          <Text style={styles.note}>{t('Gösterilen porsiyon yalnızca başlangıç değeridir; içtiğiniz gerçek miktarı düzenleyin.')}</Text>
        </View>
      ) : (
        (['caffeine', 'other', 'alcohol'] as const).map((category) => (
          <View key={category}>
            <Text style={styles.label}>{t(category === 'caffeine' ? 'KAFEİNLİ İÇECEKLER' : category === 'other' ? 'DİĞER İÇECEKLER' : 'ALKOLLÜ İÇECEKLER')}</Text>
            {BEVERAGE_CATALOG.filter((drink) => drink.category === category).map((drink) => (
              <TouchableOpacity key={drink.id} accessibilityRole="button"
                accessibilityLabel={t(drink.name)} onPress={() => select(drink)} style={styles.row}>
                <Text style={styles.emoji}>{drink.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{t(drink.name)}</Text>
                  <Text style={styles.description}>{t(drink.description)}</Text>
                </View>
                <Text style={styles.link}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))
      )}
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: typography.family.heading, fontSize: 26, color: colors.textPrimary, marginBottom: spacing.sm },
  name: { fontFamily: typography.family.primary, fontSize: 17, color: colors.textPrimary },
  note: { fontFamily: typography.family.primary, color: colors.textSecondary, fontSize: 14, lineHeight: 21, marginVertical: spacing.sm },
  label: { fontFamily: typography.family.primary, color: colors.textSecondary, fontSize: 12, letterSpacing: 1, marginTop: spacing.lg, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  emoji: { fontSize: 28 },
  description: { fontFamily: typography.family.primary, fontSize: 12, lineHeight: 18, color: colors.textSecondary, marginTop: 4 },
  link: { color: colors.primary, fontSize: 18 },
  back: { minHeight: 44, justifyContent: 'center', marginBottom: spacing.sm },
  error: { color: colors.error, fontSize: 14, marginVertical: spacing.sm },
});
