import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Keyboard } from 'react-native';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { parseDrinkAmount } from '../core/fluid-intake';
import { colors } from '../design-system/theme/colors';
import { entryStyles as styles } from './entry-styles';
import { useDurableSave } from './use-durable-save';
export function WaterEntryForm({ onSaved }: { onSaved: () => void }) {
 const { t } = useTranslation();
 const add = useAppStore(s => s.addWater);
 const customCups = useAppStore(s => s.customCups) ?? [];
 const [customAmount, setCustomAmount] = useState('');
 const amount = parseDrinkAmount(customAmount);
 const durable = useDurableSave(() => { Keyboard.dismiss(); onSaved(); });
 const quickAddOptions = [100, 250, 500];
 const handleQuickAdd = (value: number) => durable.save(() => add(value));
 const handleCustomAdd = () => { if (durable.failed || amount !== null) return durable.save(() => add(amount ?? 0)); };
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
                              disabled={durable.locked}
                              onPress={() => handleQuickAdd(cup.amount)}
                              activeOpacity={0.7}
                            >
                              <Text style={styles.customCupName}>{cup.id === 'small' ? t('Küçük Bardak') : cup.id === 'medium' ? t('Bardak') : cup.id === 'large' ? t('Şişe') : cup.name}</Text>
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
                          testID="custom-water-input"
                          placeholder={t("Özel miktar (ml)")}
                          placeholderTextColor={colors.textTertiary}
                          keyboardType="number-pad"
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
