export const colors = {
  // Core backgrounds
  background: '#EBF2FC',        // Serene soft ice-blue background (gets rid of stark paper white)
  surface: '#FFFFFF',           // Pristine white surface cards (stands out beautifully)
  surfaceHighlight: '#E0EBF7',  // Soft ice-blue pressed background highlight
  surfaceElevated: '#FFFFFF',

  // Brand
  primary: '#1B60D1',           // Sapphire blue (Quiet luxury)
  primaryMuted: 'rgba(27, 96, 209, 0.08)',
  secondary: '#107C74',         // Healthy soft pine/teal
  secondaryMuted: 'rgba(16, 124, 116, 0.08)',

  // Semantic
  success: '#0F8243',           // Safe positive green
  successMuted: 'rgba(15, 130, 67, 0.08)',
  warning: '#B06000',           // Amber warn
  warningMuted: 'rgba(176, 96, 0, 0.08)',
  error: '#D93025',             // Elegant medical red
  errorMuted: 'rgba(217, 48, 37, 0.08)',

  // Text
  textPrimary: '#1C2738',       // Readability slate dark blue-grey (fits ice-blue theme)
  textSecondary: '#5A6E85',     // Soft slate-blue grey
  textTertiary: '#8FA3B8',      // Muted ice-grey
  textInverse: '#FFFFFF',       // Contrast white

  // Borders & overlays
  border: 'rgba(27, 96, 209, 0.08)', // Ultra-premium soft sapphire border outline (prevents flat stacking!)
  borderLight: 'rgba(27, 96, 209, 0.15)',
  glassBackground: 'rgba(255, 255, 255, 0.85)',
  overlay: 'rgba(28, 39, 56, 0.35)',
  glassOverlay: 'rgba(28, 39, 56, 0.18)',
  glassPressed: 'rgba(255, 255, 255, 0.12)',

  // Gradient stops for progress ring
  progressLight: '#5CBAF2',
  gradientStart: '#1B60D1',
  gradientEnd: '#107C74',

  // Tab bar
  tabBarBackground: 'rgba(255, 255, 255, 0.94)',
  tabBarActive: '#1B60D1',
  tabBarInactive: '#8FA3B8',
} as const;
