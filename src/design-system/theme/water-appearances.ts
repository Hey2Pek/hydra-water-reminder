import { colors } from './colors';

// Cosmetic water tokens only. Navigation, forms, contrast and goal logic stay unchanged.
export const waterAppearances = {
  classic: { title: 'Hydra mavisi', weeks: 0, water: [colors.primary, colors.progressLight], drop: 'regular', wave: 0.05 },
  ice: { title: 'Buz mavisi', weeks: 1, water: ['#2379B8', '#90D8F4'], drop: 'duotone', wave: 0.025 },
  turquoise: { title: 'Turkuaz kıyı', weeks: 3, water: ['#087F8C', '#60D6D1'], drop: 'bold', wave: 0.04 },
  midnight: { title: 'Gece denizi', weeks: 6, water: ['#254A96', '#769DE0'], drop: 'fill', wave: 0.065 },
} as const;
export type WaterAppearanceId = keyof typeof waterAppearances;
export const waterAppearanceIds = Object.keys(waterAppearances) as WaterAppearanceId[];
export function isWaterAppearanceId(value: unknown): value is WaterAppearanceId {
  return typeof value === 'string' && Object.hasOwn(waterAppearances, value);
}
