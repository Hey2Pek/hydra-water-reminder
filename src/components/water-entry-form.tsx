import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Keyboard } from 'react-native';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { parseWaterInput, waterMl, waterValue } from '../core/units';
import { useUnits } from './use-units';
import { colors } from '../design-system/theme/colors';
import { entryStyles as styles } from './entry-styles';
import { useDurableSave } from './use-durable-save';
export function WaterEntryForm({ onSaved }: { onSaved: () => void }) {
 const { t } = useTranslation();
 const add = useAppStore(s => s.addWater);
 const feedback = useAppStore(s => s.setWaterSaveFeedback);
 const units = useUnits();
 const savedAmount = useRef(0);
 const customCups = useAppStore(s => s.customCups) ?? [];
 const [customAmount, setCustomAmount] = useState('');
 const previousUnit = useRef(units.water);
 useEffect(() => {
  if (previousUnit.current === units.water) return;
  const ml = parseWaterInput(customAmount, previousUnit.current);
  if (ml !== null) setCustomAmount(String(Math.round(waterValue(ml, units.water) * 100) / 100));
  previousUnit.current = units.water;
 }, [units.water, customAmount]);
 const amount = parseWaterInput(customAmount, units.water);
 const durable = useDurableSave(() => { Keyboard.dismiss(); feedback?.(savedAmount.current); onSaved(); });
 const quickAddOptions = units.water === 'ml' ? [100, 250, 500] : [4, 8, 16].map(value => waterMl(value, units.water));
 const handleQuickAdd = (value: number) => { if (!durable.locked) savedAmount.current = value; return durable.save(() => add(value)); };
 const handleCustomAdd = () => { if (durable.failed || amount !== null) { if (!durable.failed) savedAmount.current = amount!; return durable.save(() => add(amount ?? 0)); } };
 return <View>
                      <Text style={styles.modalTitle}>{t("Su Ekle")}</Text>

                      {/* Quick options */}
                      <View style={styles.quickGrid}>
                        {quickAddOptions.map((amount) => (
                          <TouchableOpacity
                            key={amount}
                            style={styles.quickCard}
                            testID={"quick-water-" + amount}
                            disabled={durable.locked}
                            onPress={() => handleQuickAdd(amount)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.quickAmount}>{units.waterNumber(amount)}</Text>
                            <Text style={styles.quickUnit}>{units.waterUnit}</Text>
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
                              disabled={durable.locked}
                              onPress={() => handleQuickAdd(cup.amount)}
                              activeOpacity={0.7}
                            >
                              <Text style={styles.customCupName}>{cup.id === 'small' ? t('Küçük Bardak') : cup.id === 'medium' ? t('Bardak') : cup.id === 'large' ? t('Şişe') : cup.name}</Text>
                              <Text style={styles.customCupAmount}>{units.waterText(cup.amount)}</Text>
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
                          testID="custom-water-input"
                          placeholder={t('Özel miktar ({0})', { 0: units.waterUnit })}
                          placeholderTextColor={colors.textTertiary}
                          keyboardType="decimal-pad"
                        />
                        <TouchableOpacity
                          style={[styles.customButton, (!customAmount || amount === null || durable.busy) && styles.customButtonDisabled]}
                          onPress={handleCustomAdd}
                          disabled={durable.busy || (!durable.failed && amount === null)}
                          testID="custom-water-save"
                          activeOpacity={0.8}
                        >
                          <Text style={styles.customButtonText}>{t(durable.failed ? 'Tekrar dene' : durable.busy ? 'Kaydediliyor…' : 'Ekle')}</Text>
                        </TouchableOpacity>
                      </View>
 {durable.failed && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
 </View>;
}
