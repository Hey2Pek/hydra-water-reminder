import type { PropsWithChildren } from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

export type LiquidGlassProviderProps = PropsWithChildren;
export interface AdaptiveGlassSurfaceProps extends ViewProps {
  glassStyle?: StyleProp<ViewStyle>;
  isInteractive?: boolean;
  tintColor?: string;
}
