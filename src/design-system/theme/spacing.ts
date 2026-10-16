export const spacing = {
  xs: 4,
  sm: 8,
  smPlus: 12,
  mdPlus: 20,
  xlPlus: 40,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  card: 20,
  full: 9999,
} as const;

export const hitSlop = {
  top: 12,
  bottom: 12,
  left: 12,
  right: 12,
} as const;

// Shared floating tab geometry; material is native glass only on supported iOS.
export const glassLayout = {
  tabHeight: 68,
  actionSize: 56,
  tabActionSize: 48,
  sheetRadius: 28,
} as const;
