import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { glassLayout, spacing } from '../../design-system/theme/spacing';
import type { AdaptiveGlassSurfaceProps, LiquidGlassProviderProps } from './liquid-glass.types';

// Android/web deliberately keep the existing design; never load an iOS view manager.
export function LiquidGlassProvider({ children }: LiquidGlassProviderProps) {
  return <>{children}</>;
}
export function useLiquidGlass() { return false; }
export function useGlassScrollPadding(): number | undefined {
  const insets = useSafeAreaInsets();
  return glassLayout.tabHeight + Math.max(insets.bottom, spacing.sm) + spacing.xs + spacing.xxl;
}
export function AdaptiveGlassSurface({ glassStyle: _glassStyle, effectStyle: _effectStyle, isInteractive: _interactive, tintColor: _tintColor, ...props }: AdaptiveGlassSurfaceProps) {
  return <View {...props} />;
}
