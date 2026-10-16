import React, { createContext, use, useEffect, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { colors } from '../../design-system/theme/colors';
import { glassLayout, spacing } from '../../design-system/theme/spacing';
import type { AdaptiveGlassSurfaceProps, LiquidGlassProviderProps } from './liquid-glass.types';

const GlassContext = createContext(false);

export function LiquidGlassProvider({ children }: LiquidGlassProviderProps) {
  const [supported] = useState(() => {
    try { return isLiquidGlassAvailable() && isGlassEffectAPIAvailable(); }
    catch { return false; } // An older installed binary must still be usable.
  });
  // Fail closed until the accessibility preference is known.
  const [reduceTransparency, setReduceTransparency] = useState(true);
  useEffect(() => {
    if (!supported) return;
    let mounted = true;
    let revision = 0;
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', (value) => {
      revision++;
      if (mounted) setReduceTransparency(value);
    });
    const requestedAt = revision;
    AccessibilityInfo.isReduceTransparencyEnabled().then((value) => {
      if (mounted && revision === requestedAt) setReduceTransparency(value);
    }).catch(() => { /* Keep the opaque fallback if the preference is unreadable. */ });
    return () => { mounted = false; subscription.remove(); };
  }, [supported]);
  return <GlassContext value={supported && !reduceTransparency}>{children}</GlassContext>;
}

export function useLiquidGlass() { return use(GlassContext); }
export function useGlassScrollPadding(): number | undefined {
  const insets = useSafeAreaInsets();
  return glassLayout.tabHeight + Math.max(insets.bottom, spacing.sm) + spacing.xs + spacing.xxl;
}

export function AdaptiveGlassSurface({ glassStyle, effectStyle = 'regular', isInteractive = false, tintColor, style, ...props }: AdaptiveGlassSurfaceProps) {
  const enabled = useLiquidGlass();
  if (!enabled) return <View {...props} style={[style, { backgroundColor: colors.surface }]} />;
  return <GlassView {...props} glassEffectStyle={effectStyle} colorScheme="light" isInteractive={isInteractive} tintColor={tintColor}
    style={[style, { backgroundColor: 'transparent', borderWidth: 0 }, glassStyle]} />;
}
