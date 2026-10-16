import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { useTranslation, getLocale } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { EXERCISE_PRESETS, type ExercisePreset } from '../core/beverageCatalog';
import { calculateExerciseHydration, getExerciseDistanceError, getIntensityLabel, type ExerciseIntensity } from '../core/ai/exercise-hydration-engine';
import { exerciseWaterAdvice } from '../core/exercise-water-advice';
import { weatherAdvice } from '../core/weather/weather-advice';
import { WeatherAttribution } from './weather-attribution';
import { estimateExerciseGoalAddition, exerciseGoalAddition } from '../core/exercise-water-plan';
import { ExerciseGoalOption } from './exercise-goal-option';
import { colors } from '../design-system/theme/colors';
import { entryStyles as styles } from './entry-styles';
import { useDurableSave } from './use-durable-save';
const formatPace = (seconds: number, unit: string) => Math.floor(seconds / 60) + ':' + String(Math.round(seconds % 60)).padStart(2, '0') + ' ' + unit;
export function ExerciseEntryForm({ onSaved }: { onSaved: () => void }) {
 const { t } = useTranslation();
 const durable = useDurableSave(onSaved);
 const { addExercise, userProfile, baseGoal, todayExerciseLogs, weatherTemp, weatherHumidity, weatherApparentTemp, weatherUpdatedAt, locationMode } = useAppStore();
 const [selectedExercise, setSelectedExercise] = useState<ExercisePreset | null>(null);
 const [exerciseDuration, setExerciseDuration] = useState(30);
 const [exerciseIntensity, setExerciseIntensity] = useState<ExerciseIntensity>('moderate');
 const [exerciseDistance, setExerciseDistance] = useState('');
 const [addToGoal, setAddToGoal] = useState(false);
 const durationPresets = [15, 30, 45, 60, 90, 120];
 const intensityOptions: ExerciseIntensity[] = ['light', 'moderate', 'vigorous', 'very_vigorous'];
 const parsedExerciseDistance = exerciseDistance.trim() ? Number(exerciseDistance.replace(',', '.')) : null;
 const exerciseDistanceError = selectedExercise && parsedExerciseDistance !== null
 ? !/^\d+(?:[.,]\d{1,2})?$/.test(exerciseDistance.trim()) ? 'Geçerli bir mesafe girin.'
 : getExerciseDistanceError({ exerciseId: selectedExercise.id, durationMinutes: exerciseDuration, distance: parsedExerciseDistance, distanceUnit: selectedExercise.distanceUnit }) : null;
 const exerciseEstimate = selectedExercise && !exerciseDistanceError ? calculateExerciseHydration({
  exerciseId: selectedExercise.id, durationMinutes: exerciseDuration, distance: parsedExerciseDistance,
  distanceUnit: selectedExercise.distanceUnit, manualIntensity: exerciseIntensity,
  weightKg: userProfile?.weight, heightCm: userProfile?.height, sweatLevel: userProfile?.sweatLevel,
 }) : null;
 const suggestedAddition = exerciseEstimate ? estimateExerciseGoalAddition({
  durationMinutes: exerciseDuration, metValue: exerciseEstimate.metValue, profile: userProfile,
  baseGoalMl: baseGoal, existingAdditionMl: exerciseGoalAddition(todayExerciseLogs),
 }) : 0;
 const advice = exerciseWaterAdvice({ durationMinutes: exerciseDuration, intensity: exerciseEstimate?.intensity ?? exerciseIntensity,
  temperature: locationMode === 'off' ? null : weatherTemp, humidity: weatherHumidity, apparentTemperature: weatherApparentTemp, weatherUpdatedAt });
 const weather = weatherAdvice(locationMode === 'off' ? null : weatherTemp, weatherHumidity, weatherApparentTemp, weatherUpdatedAt);
 const handleExerciseAdd = () => {
  if (!durable.failed && (!selectedExercise || !exerciseEstimate || exerciseDistanceError)) return;
  return durable.save(() => {
   if (!selectedExercise || !exerciseEstimate) return;
   addExercise({ exerciseId: selectedExercise.id, exerciseName: selectedExercise.name, emoji: selectedExercise.emoji,
    durationMinutes: exerciseDuration, distance: parsedExerciseDistance ?? undefined,
    distanceUnit: parsedExerciseDistance === null ? undefined : selectedExercise.distanceUnit,
    averageSpeedKmh: exerciseEstimate.averageSpeedKmh ?? undefined, intensity: exerciseEstimate.intensity,
    metValue: exerciseEstimate.metValue, calculationVersion: exerciseEstimate.calculationVersion,
    waterCompensation: 0, waterGoalAdditionMl: addToGoal ? suggestedAddition : 0 });
  });
 };
 return <View>
                      <Text style={styles.modalTitle}>{t("Egzersiz Kaydet")}</Text>
                      <Text style={styles.modalSubtitle}>
                        {t('Sürenizi ve temponuzu kaydedin.')}</Text>

                      {/* Exercise type selection */}
                      <Text style={styles.beverageSectionLabel}>{t("EGZERSİZ TÜRÜ")}</Text>
                      <View style={styles.exerciseGrid}>
                        {EXERCISE_PRESETS.map((ex) => (
                          <TouchableOpacity
                            key={ex.id}
                            style={[
                              styles.exerciseCard,
                              selectedExercise?.id === ex.id && styles.exerciseCardActive,
                            ]}
                            testID={"exercise-type-" + ex.id}
                            disabled={durable.locked}
                            onPress={() => {
                              setSelectedExercise(ex);
                              setAddToGoal(false);
                              setExerciseDistance('');
                              setExerciseIntensity(ex.defaultIntensity);
                            }}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.exerciseCardEmoji}>{ex.emoji}</Text>
                            <Text style={[
                              styles.exerciseCardName,
                              selectedExercise?.id === ex.id && styles.exerciseCardNameActive,
                            ]}>{t(ex.name)}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      {/* Duration selection */}
                      {selectedExercise && (
                        <View>
                          <Text style={styles.beverageSectionLabel}>{t("SÜRE")}</Text>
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
                                testID={"exercise-duration-" + mins}
                                disabled={durable.locked}
                                onPress={() => { setExerciseDuration(mins); setAddToGoal(false); }}
                                activeOpacity={0.7}
                              >
                                <Text style={[
                                  styles.durationChipText,
                                  exerciseDuration === mins && styles.durationChipTextActive,
                                ]}>{mins} {t("dk")}</Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>

                          {selectedExercise.measurementKind === 'distance' && (
                            <View>
                              <Text style={styles.beverageSectionLabel}>
                                {t("MESAFE (İSTEĞE BAĞLI)")}</Text>
                              <View style={[
                                styles.exerciseDistanceRow,
                                exerciseDistanceError && styles.exerciseDistanceRowError,
                              ]}>
                                <TextInput
                                  style={styles.exerciseDistanceInput}
                                  testID="exercise-distance"
                                  value={exerciseDistance}
                                  onChangeText={value => { setExerciseDistance(value); setAddToGoal(false); }}
                                  editable={!durable.locked}
                                  placeholder={selectedExercise.distanceUnit === 'm' ? t("Örn. 1000") : t("Örn. 4,0")}
                                  placeholderTextColor={colors.textTertiary}
                                  keyboardType="decimal-pad"
                                  returnKeyType="done"
                                  accessibilityLabel={t("{0} mesafesi", { 0: t(selectedExercise.name) })}
                                />
                                <Text style={styles.exerciseDistanceUnit}>
                                  {selectedExercise.distanceUnit}
                                </Text>
                              </View>
                              {exerciseDistanceError && (
                                <Text selectable style={styles.exerciseInputError}>
                                  {t(exerciseDistanceError)}
                                </Text>
                              )}
                              {!exerciseDistance.trim() && (
                                <Text style={styles.exerciseHelperText}>
                                  {t("Mesafeyi bilmiyorsanız aşağıdan yoğunluğu seçebilirsiniz.")}</Text>
                              )}
                            </View>
                          )}

                          {(selectedExercise.measurementKind === 'intensity'
                            || !exerciseDistance.trim()) && (
                            <View>
                              <Text style={styles.beverageSectionLabel}>{t("YOĞUNLUK")}</Text>
                              <View style={styles.intensityRow}>
                                {intensityOptions.map((intensity) => (
                                  <TouchableOpacity
                                    key={intensity}
                                    style={[
                                      styles.intensityChip,
                                      exerciseIntensity === intensity && styles.intensityChipActive,
                                    ]}
                                    disabled={durable.locked}
                                    onPress={() => { setExerciseIntensity(intensity); setAddToGoal(false); }}
                                    activeOpacity={0.7}
                                  >
                                    <Text style={[
                                      styles.intensityChipText,
                                      exerciseIntensity === intensity && styles.intensityChipTextActive,
                                    ]}>
                                      {t(getIntensityLabel(intensity))}
                                    </Text>
                                  </TouchableOpacity>
                                ))}
                              </View>
                            </View>
                          )}

                          {/* Preview */}
                          {exerciseEstimate && (
                          <View style={styles.exercisePreview}>
                            <Text style={styles.exercisePreviewText}>
                              {selectedExercise.emoji} {t(selectedExercise.name)} — {exerciseDuration} {t("dk")}</Text>
                            {exerciseEstimate.averageSpeedKmh !== null && (
                              <Text selectable style={styles.exercisePreviewMeta}>
                                {exerciseEstimate.averageSpeedKmh.toLocaleString(getLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} {t("km/sa")}{selectedExercise.id === 'swimming' && exerciseEstimate.paceSecondsPer100m
                                  ? ` • ${formatPace(exerciseEstimate.paceSecondsPer100m, '/100 m')}`
                                  : exerciseEstimate.paceSecondsPerKm
                                    ? ` • ${formatPace(exerciseEstimate.paceSecondsPerKm, t("dk/km"))}`
                                    : ''}
                              </Text>
                            )}
                            <Text style={styles.exercisePreviewMeta}>
                              {t(getIntensityLabel(exerciseEstimate.intensity))}
                            </Text>
                            <Text selectable style={styles.exercisePreviewMeta}>
                              {t(advice)}
                            </Text>
                            {(weather === 'hot' || weather === 'hot-humid') && <WeatherAttribution />}
                            {suggestedAddition > 0 && <>
                              <ExerciseGoalOption label={t('Hedefime +{0} ml ekle', { 0: suggestedAddition })}
                                value={addToGoal} onValueChange={setAddToGoal} disabled={durable.locked} />
                              <Text style={styles.exercisePreviewMeta}>{t('Tahminidir; sıvı kısıtlamanız varsa eklemeyin.')}</Text>
                            </>}
                          </View>
                          )}

{/* Add button */}
                          <TouchableOpacity
                            style={[
                              styles.exerciseAddButton,
                              Boolean(exerciseDistanceError) && styles.exerciseAddButtonDisabled,
                            ]}
                            onPress={handleExerciseAdd}
                            testID="exercise-save"
                            disabled={durable.busy || (!durable.failed && Boolean(exerciseDistanceError))}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.exerciseAddButtonText}>{t(durable.failed ? 'Tekrar dene' : durable.busy ? 'Kaydediliyor…' : 'Egzersiz Ekle')}</Text>
                          </TouchableOpacity>
                        </View>
                      )}


 {durable.failed && <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Kaydedilemedi. Tekrar deneyin.')}</Text>}
 </View>;
}
