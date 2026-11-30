import React, { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Path, Defs, ClipPath, Circle, LinearGradient, Stop, G } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSpring,
  Easing,
  interpolate,
  useReducedMotion,
  cancelAnimation,
} from 'react-native-reanimated';

const AnimatedG = Animated.createAnimatedComponent(G);

interface LiquidProgressProps {
  size: number;
  progress: number; // 0 to 1
  colors?: [string, string];
  waveHeight?: number;
}

export const LiquidProgress: React.FC<LiquidProgressProps> = ({ 
  size, 
  progress, 
  colors = ['#60A5FA', '#3B82F6'],
  waveHeight = 0.05,
}) => {
  const r = size / 2;
  
  const waveAnim = useSharedValue(0);
  const fillAnim = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) { cancelAnimation(waveAnim); waveAnim.value = 0; return; }
    // Loop from 0 to 1 over 2.5 seconds linearly
    waveAnim.value = withRepeat(
      withTiming(1, { duration: 2500, easing: Easing.linear }),
      -1,
      false
    );
    return () => cancelAnimation(waveAnim);
  }, [waveAnim, reducedMotion]);

  useEffect(() => {
    // Spring to the new progress value
    fillAnim.value = withSpring(Math.min(Math.max(progress, 0), 1), {
      damping: 15,
      stiffness: 100,
    });
  }, [fillAnim, progress]);

  const waveLength = size;
  const amplitude = size * waveHeight;
  
  // Create a continuous wave using Quadratic Beziers (Q and T)
  // We need 2 full waves to loop seamlessly when we translate by 1 waveLength
  const d = [
    `M 0 ${amplitude}`,
    `Q ${waveLength * 0.25} 0, ${waveLength * 0.5} ${amplitude}`,
    `T ${waveLength} ${amplitude}`,
    `T ${waveLength * 1.5} ${amplitude}`,
    `T ${waveLength * 2} ${amplitude}`,
    `L ${waveLength * 2} ${size * 2}`,
    `L 0 ${size * 2}`,
    `Z`
  ].join(' ');

  const waveStyle1 = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: -waveAnim.value * waveLength },
        { translateY: interpolate(fillAnim.value, [0, 1], [size * 1.05, -amplitude * 2]) }
      ],
    };
  });

  const waveStyle2 = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: -(1 - waveAnim.value) * waveLength },
        { translateY: interpolate(fillAnim.value, [0, 1], [size * 1.05, -amplitude * 2]) }
      ],
    };
  });

  return (
    <View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden', backgroundColor: 'rgba(59, 130, 246, 0.08)' }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors[0]} />
            <Stop offset="100%" stopColor={colors[1]} />
          </LinearGradient>
          <ClipPath id="circleMask">
            <Circle cx={r} cy={r} r={r} />
          </ClipPath>
        </Defs>

        <G clipPath="url(#circleMask)">
          {/* Back wave (lighter, opposite direction) */}
          {/* @ts-ignore - Reanimated supports style on Svg elements but types don't */}
          <AnimatedG style={waveStyle2 as any}>
            <Path d={d} fill={colors[0]} opacity={0.4} />
          </AnimatedG>
          
          {/* Front wave */}
          {/* @ts-ignore */}
          <AnimatedG style={waveStyle1 as any}>
            <Path d={d} fill="url(#grad)" opacity={0.85} />
          </AnimatedG>
        </G>

        {/* Optional inner shadow or glass border overlay */}
        <Circle cx={r} cy={r} r={r - 2} stroke="rgba(255,255,255,0.4)" strokeWidth={4} fill="transparent" />
      </Svg>
    </View>
  );
};
