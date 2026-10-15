import React from 'react';
import { View } from 'react-native';
import type { AdaptiveGlassSurfaceProps, LiquidGlassProviderProps } from './liquid-glass.types';

// Android/web deliberately keep the existing design; never load an iOS view manager.
export function LiquidGlassProvider({ children }: LiquidGlassProviderProps) {
  return <>{children}</>;
}
export function useLiquidGlass() { return false; }
export function useGlassScrollPadding(): number | undefined { return undefined; }
export function AdaptiveGlassSurface({ glassStyle: _glassStyle, isInteractive: _interactive, tintColor: _tintColor, ...props }: AdaptiveGlassSurfaceProps) {
  return <View {...props} />;
}
