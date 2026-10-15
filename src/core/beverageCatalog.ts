// ─── Beverage Catalog ───────────────────────────────────────
// Serving defaults are editable input shortcuts, not measured volume or a hydration prescription.

import type {
  ExerciseDistanceUnit,
  ExerciseIntensity,
} from './ai/exercise-hydration-engine';

export type BeverageCategory = 'caffeine' | 'alcohol' | 'other';

export interface BeverageType {
  id: string;
  name: string;                   // Türkçe isim
  emoji: string;
  category: BeverageCategory;
  defaultServingMl: number;       // Standart porsiyon (ml)
  waterCompensationMl: number;    // deprecated compatibility field, always zero
  freeSugarGPer100Ml?: number | null; // approximate; absent/null means unknown
  caffeinePerServingMg: number;   // Kafein miktarı (mg)
  description: string;            // Short informational description, not a water-loss estimate
}

// ─── Exercise Presets ───────────────────────────────────────
export interface ExercisePreset {
  id: string;
  name: string;
  emoji: string;
  measurementKind: 'distance' | 'intensity';
  distanceUnit?: ExerciseDistanceUnit;
  defaultIntensity: ExerciseIntensity;
  description: string;
}

// ─── Beverage Data ──────────────────────────────────────────
export const BEVERAGE_CATALOG: BeverageType[] = [
  // ── Kafeinli İçecekler ──
  {
    id: 'filter_coffee',
    name: 'Filtre Kahve',
    emoji: '☕',
    category: 'caffeine',
    defaultServingMl: 240,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 0,
    caffeinePerServingMg: 130,
    description: 'Orta miktarda tüketildiğinde sıvı alımına katkıda bulunur.',
  },
  {
    id: 'espresso',
    name: 'Espresso',
    emoji: '☕',
    category: 'caffeine',
    defaultServingMl: 30,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 0,
    caffeinePerServingMg: 63,
    description: 'Küçük porsiyon ve yoğun kafein; otomatik ek su gerektirmez.',
  },
  {
    id: 'turkish_coffee',
    name: 'Türk Kahvesi',
    emoji: '☕',
    category: 'caffeine',
    defaultServingMl: 60,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 0,
    caffeinePerServingMg: 50,
    description: 'Orta düzey kafein içerir; otomatik ek su gerektirmez.',
  },
  {
    id: 'black_tea',
    name: 'Siyah Çay',
    emoji: '🍵',
    category: 'caffeine',
    defaultServingMl: 200,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 0,
    caffeinePerServingMg: 55,
    description: 'İçerdiği su günlük sıvı alımına katkıda bulunur.',
  },
  {
    id: 'green_tea',
    name: 'Yeşil Çay',
    emoji: '🍵',
    category: 'caffeine',
    defaultServingMl: 200,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 0,
    caffeinePerServingMg: 35,
    description: 'Orta tüketimde hidrasyonu olumsuz etkilemesi beklenmez.',
  },
  {
    id: 'matcha',
    name: 'Matcha',
    emoji: '🍵',
    category: 'caffeine',
    defaultServingMl: 240,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 0,
    caffeinePerServingMg: 70,
    description: 'Kafein içerir; otomatik ek su hedefi oluşturmaz.',
  },
  {
    id: 'energy_drink',
    name: 'Enerji İçeceği',
    emoji: '⚡',
    category: 'caffeine',
    defaultServingMl: 250,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 11,
    caffeinePerServingMg: 80,
    description: 'Kafein ve şeker içerir; ek su yerine ölçülü tüketim önerilir.',
  },
  {
    id: 'cola',
    name: 'Kola (şekerli)',
    emoji: '🥤',
    category: 'caffeine',
    defaultServingMl: 330,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 10.6,
    caffeinePerServingMg: 35,
    description: 'Sıvı sağlar ancak yüksek şeker nedeniyle suyun yerini tutmamalıdır.',
  },

  {
    id: 'cola_zero', name: 'Kola (şekersiz)', emoji: '🥤', category: 'caffeine',
    defaultServingMl: 330, waterCompensationMl: 0, caffeinePerServingMg: 32,
    freeSugarGPer100Ml: 0, description: 'Şeker içermez; kafein miktarı ürüne göre değişebilir.',
  },
  {
    id: 'coffee_sweetened', name: 'Şekerli Kahve', emoji: '☕', category: 'caffeine',
    defaultServingMl: 240, waterCompensationMl: 0, caffeinePerServingMg: 130,
    freeSugarGPer100Ml: null, description: 'Kafein tahminidir; eklenen şeker bilinmiyorsa sıfır kabul edilmez.',
  },
  {
    id: 'decaf_coffee', name: 'Kafeinsiz Kahve', emoji: '☕', category: 'other',
    defaultServingMl: 240, waterCompensationMl: 0, caffeinePerServingMg: 3,
    freeSugarGPer100Ml: 0, description: 'Sade hazırlanmış kahve içindir; az miktarda kafein içerebilir.',
  },
  {
    id: 'tea_sweetened', name: 'Şekerli Çay', emoji: '🍵', category: 'caffeine',
    defaultServingMl: 200, waterCompensationMl: 0, caffeinePerServingMg: 55,
    freeSugarGPer100Ml: null, description: 'Kafein tahminidir; eklenen şeker bilinmiyorsa sıfır kabul edilmez.',
  },
  // ── Alkollü İçecekler ──
  {
    id: 'beer',
    name: 'Bira',
    emoji: '🍺',
    category: 'alcohol',
    defaultServingMl: 330,
    waterCompensationMl: 0,
    caffeinePerServingMg: 0,
    description: 'Alkol içerir; yalnızca kayıt edilir, sıvı hedefine sayılmaz.',
  },
  {
    id: 'wine',
    name: 'Şarap',
    emoji: '🍷',
    category: 'alcohol',
    defaultServingMl: 150,
    waterCompensationMl: 0,
    caffeinePerServingMg: 0,
    description: 'Alkol için sabit bir su kaybı veya telafi miktarı hesaplanmaz.',
  },
  {
    id: 'spirit',
    name: 'Sert İçki',
    emoji: '🍸',
    category: 'alcohol',
    defaultServingMl: 45,
    waterCompensationMl: 0,
    caffeinePerServingMg: 0,
    description: 'Alkolün etkileri su içerek giderilmez; sıvı hedefine sayılmaz.',
  },

  // ── Diğer İçecekler ──
  {
    id: 'juice',
    name: 'Meyve Suyu',
    emoji: '🧃',
    category: 'other',
    defaultServingMl: 250,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 10,
    caffeinePerServingMg: 0,
    description: 'Kaydedilen hacmi sıvı alımına katılır; şeker içeriğine dikkat edin.',
  },
  {
    id: 'milk',
    name: 'Süt',
    emoji: '🥛',
    category: 'other',
    defaultServingMl: 200,
    waterCompensationMl: 0,
    freeSugarGPer100Ml: 0,
    caffeinePerServingMg: 0,
    description: 'Kaydedilen hacmi sıvı alımına katılır; kişisel beslenme tercihlerinizi gözetin.',
  },
];

// ─── Exercise Data ──────────────────────────────────────────
// Mesafe destekleyen aktivitelerde hızdan MET, diğerlerinde seçilen yoğunluk
// kullanılır. Su tahmini merkezi egzersiz hidrasyon motorunda yapılır.
export const EXERCISE_PRESETS: ExercisePreset[] = [
  {
    id: 'walking',
    name: 'Yürüyüş',
    emoji: '🚶',
    measurementKind: 'distance',
    distanceUnit: 'km',
    defaultIntensity: 'moderate',
    description: 'Hafif tempo, düşük terleme.',
  },
  {
    id: 'running',
    name: 'Koşu',
    emoji: '🏃',
    measurementKind: 'distance',
    distanceUnit: 'km',
    defaultIntensity: 'vigorous',
    description: 'Yüksek tempo, yoğun terleme.',
  },
  {
    id: 'cycling',
    name: 'Bisiklet',
    emoji: '🚴',
    measurementKind: 'distance',
    distanceUnit: 'km',
    defaultIntensity: 'moderate',
    description: 'Orta-yüksek tempo, rüzgar etkisi.',
  },
  {
    id: 'swimming',
    name: 'Yüzme',
    emoji: '🏊',
    measurementKind: 'distance',
    distanceUnit: 'm',
    defaultIntensity: 'moderate',
    description: 'Suda terleme fark edilmez ama gerçekleşir.',
  },
  {
    id: 'gym',
    name: 'Ağırlık / Fitness',
    emoji: '🏋️',
    measurementKind: 'intensity',
    defaultIntensity: 'moderate',
    description: 'Ağır setlerde yoğun terleme.',
  },
  {
    id: 'yoga',
    name: 'Yoga / Pilates',
    emoji: '🧘',
    measurementKind: 'intensity',
    defaultIntensity: 'light',
    description: 'Düşük yoğunlukta, minimal terleme.',
  },
  {
    id: 'team_sport',
    name: 'Takım Sporu',
    emoji: '⚽',
    measurementKind: 'intensity',
    defaultIntensity: 'vigorous',
    description: 'Futbol, basketbol vb. — yoğun koşu ve terleme.',
  },
  {
    id: 'other_exercise',
    name: 'Diğer Egzersiz',
    emoji: '💪',
    measurementKind: 'intensity',
    defaultIntensity: 'moderate',
    description: 'Genel egzersiz, ortalama terleme oranı.',
  },
];

// ─── Helper Functions ───────────────────────────────────────
export function getBeverageById(id: string): BeverageType | undefined {
  return BEVERAGE_CATALOG.find((b) => b.id === id);
}

export function getExercisePresetById(id: string): ExercisePreset | undefined {
  return EXERCISE_PRESETS.find((e) => e.id === id);
}

export function getCaffeineCategory(): BeverageType[] {
  return BEVERAGE_CATALOG.filter((b) => b.category === 'caffeine');
}

export function getAlcoholCategory(): BeverageType[] {
  return BEVERAGE_CATALOG.filter((b) => b.category === 'alcohol');
}

export function getOtherCategory(): BeverageType[] {
  return BEVERAGE_CATALOG.filter((b) => b.category === 'other');
}
