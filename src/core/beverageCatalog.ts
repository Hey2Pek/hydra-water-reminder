// ─── Beverage Catalog ───────────────────────────────────────
// Bilimsel araştırmalara dayalı içecek kataloğu.
// Her içeceğin su ihtiyacına etkisi ve diüretik özellikleri tanımlanmıştır.

export type BeverageCategory = 'caffeine' | 'alcohol' | 'other';

export interface BeverageType {
  id: string;
  name: string;                   // Türkçe isim
  emoji: string;
  category: BeverageCategory;
  defaultServingMl: number;       // Standart porsiyon (ml)
  waterCompensationMl: number;    // 1 porsiyon başına ek su ihtiyacı (ml)
  caffeinePerServingMg: number;   // Kafein miktarı (mg)
  description: string;            // Neden ek su gerektirdiğinin kısa açıklaması
}

// ─── Exercise Presets ───────────────────────────────────────
export interface ExercisePreset {
  id: string;
  name: string;
  emoji: string;
  compensationPerMinuteMl: number; // Dakika başına ek su ihtiyacı (ml)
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
    waterCompensationMl: 80,
    caffeinePerServingMg: 130,
    description: 'Yüksek kafein diüretik etki yapar, idrar çıkışını artırır.',
  },
  {
    id: 'espresso',
    name: 'Espresso',
    emoji: '☕',
    category: 'caffeine',
    defaultServingMl: 30,
    waterCompensationMl: 50,
    caffeinePerServingMg: 63,
    description: 'Küçük porsiyon ama yoğun kafein içerir.',
  },
  {
    id: 'turkish_coffee',
    name: 'Türk Kahvesi',
    emoji: '☕',
    category: 'caffeine',
    defaultServingMl: 60,
    waterCompensationMl: 60,
    caffeinePerServingMg: 50,
    description: 'Yoğun demleme yöntemi, orta-yüksek kafein seviyesi.',
  },
  {
    id: 'black_tea',
    name: 'Siyah Çay',
    emoji: '🍵',
    category: 'caffeine',
    defaultServingMl: 200,
    waterCompensationMl: 40,
    caffeinePerServingMg: 55,
    description: 'Orta düzey diüretik etki; günlük tüketimde tolerans gelişir.',
  },
  {
    id: 'green_tea',
    name: 'Yeşil Çay',
    emoji: '🍵',
    category: 'caffeine',
    defaultServingMl: 200,
    waterCompensationMl: 30,
    caffeinePerServingMg: 35,
    description: 'Hafif diüretik etki, antioksidan açısından zengin.',
  },
  {
    id: 'matcha',
    name: 'Matcha',
    emoji: '🍵',
    category: 'caffeine',
    defaultServingMl: 240,
    waterCompensationMl: 40,
    caffeinePerServingMg: 70,
    description: 'L-theanin içerir ama kafein seviyesi siyah çaya yakındır.',
  },
  {
    id: 'energy_drink',
    name: 'Enerji İçeceği',
    emoji: '⚡',
    category: 'caffeine',
    defaultServingMl: 250,
    waterCompensationMl: 100,
    caffeinePerServingMg: 150,
    description: 'Yüksek kafein + şeker kombinasyonu güçlü diüretik etki yaratır.',
  },
  {
    id: 'cola',
    name: 'Kola / Gazlı İçecek',
    emoji: '🥤',
    category: 'caffeine',
    defaultServingMl: 330,
    waterCompensationMl: 30,
    caffeinePerServingMg: 35,
    description: 'Düşük kafein ama yüksek şeker ozmotik etki yapabilir.',
  },

  // ── Alkollü İçecekler ──
  {
    id: 'beer',
    name: 'Bira',
    emoji: '🍺',
    category: 'alcohol',
    defaultServingMl: 330,
    waterCompensationMl: 120,
    caffeinePerServingMg: 0,
    description: 'Alkol vasopressin hormonunu baskılar, böbreklerden su kaybı artar.',
  },
  {
    id: 'wine',
    name: 'Şarap',
    emoji: '🍷',
    category: 'alcohol',
    defaultServingMl: 150,
    waterCompensationMl: 150,
    caffeinePerServingMg: 0,
    description: '%13 ABV ile net ~100ml sıvı kaybına sebep olabilir.',
  },
  {
    id: 'spirit',
    name: 'Sert İçki',
    emoji: '🍸',
    category: 'alcohol',
    defaultServingMl: 45,
    waterCompensationMl: 200,
    caffeinePerServingMg: 0,
    description: 'Rakı, viski, votka — en güçlü diüretik etki. ~%40 ABV.',
  },

  // ── Diğer İçecekler ──
  {
    id: 'juice',
    name: 'Meyve Suyu',
    emoji: '🧃',
    category: 'other',
    defaultServingMl: 250,
    waterCompensationMl: 0,
    caffeinePerServingMg: 0,
    description: 'Diüretik etkisi yok, hidrasyon sağlar.',
  },
  {
    id: 'milk',
    name: 'Süt',
    emoji: '🥛',
    category: 'other',
    defaultServingMl: 200,
    waterCompensationMl: 0,
    caffeinePerServingMg: 0,
    description: 'Elektrolit içeriği sayesinde suydan bile daha iyi hidrate eder.',
  },
];

// ─── Exercise Data ──────────────────────────────────────────
// Her 30dk egzersiz için ~200ml ek su ihtiyacı temel alınmıştır.
// Egzersiz türüne göre terleme oranları farklılaşır.
export const EXERCISE_PRESETS: ExercisePreset[] = [
  {
    id: 'walking',
    name: 'Yürüyüş',
    emoji: '🚶',
    compensationPerMinuteMl: 4, // ~120ml / 30dk
    description: 'Hafif tempo, düşük terleme.',
  },
  {
    id: 'running',
    name: 'Koşu',
    emoji: '🏃',
    compensationPerMinuteMl: 8, // ~240ml / 30dk
    description: 'Yüksek tempo, yoğun terleme.',
  },
  {
    id: 'cycling',
    name: 'Bisiklet',
    emoji: '🚴',
    compensationPerMinuteMl: 7, // ~210ml / 30dk
    description: 'Orta-yüksek tempo, rüzgar etkisi.',
  },
  {
    id: 'swimming',
    name: 'Yüzme',
    emoji: '🏊',
    compensationPerMinuteMl: 5, // ~150ml / 30dk
    description: 'Suda terleme fark edilmez ama gerçekleşir.',
  },
  {
    id: 'gym',
    name: 'Ağırlık / Fitness',
    emoji: '🏋️',
    compensationPerMinuteMl: 7, // ~210ml / 30dk
    description: 'Ağır setlerde yoğun terleme.',
  },
  {
    id: 'yoga',
    name: 'Yoga / Pilates',
    emoji: '🧘',
    compensationPerMinuteMl: 3, // ~90ml / 30dk
    description: 'Düşük yoğunlukta, minimal terleme.',
  },
  {
    id: 'team_sport',
    name: 'Takım Sporu',
    emoji: '⚽',
    compensationPerMinuteMl: 9, // ~270ml / 30dk
    description: 'Futbol, basketbol vb. — yoğun koşu ve terleme.',
  },
  {
    id: 'other_exercise',
    name: 'Diğer Egzersiz',
    emoji: '💪',
    compensationPerMinuteMl: 6, // ~180ml / 30dk — genel ortalama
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
