import React, { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, {
  css,
  cubicBezier,
  useReducedMotion,
} from 'react-native-reanimated';
import { FireSimple } from 'phosphor-react-native';
import { colors } from '../design-system/theme/colors';

const flameFlicker = css.keyframes({
  '0%, 100%': { transform: [{ translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }, { rotate: '-1deg' }] },
  '28%': { transform: [{ translateY: -2 }, { scaleX: 0.97 }, { scaleY: 1.05 }, { rotate: '1deg' }] },
  '62%': { transform: [{ translateY: -1 }, { scaleX: 1.03 }, { scaleY: 0.98 }, { rotate: '-0.5deg' }] },
});
const innerFlicker = css.keyframes({
  '0%, 100%': { opacity: 0.85, transform: [{ scaleX: 0.96 }, { scaleY: 1 }] },
  '50%': { opacity: 1, transform: [{ scaleX: 1.06 }, { scaleY: 1.09 }] },
});
const glowBreath = css.keyframes({
  '0%, 100%': { opacity: 0.55, transform: [{ scale: 0.94 }] },
  '50%': { opacity: 0.9, transform: [{ scale: 1.06 }] },
});
const sparkRise = css.keyframes({
  '0%': { opacity: 0, transform: [{ translateY: 0 }, { translateX: 0 }, { scale: 0.7 }] },
  '18%': { opacity: 0.8, transform: [{ translateY: -14 }, { translateX: -2 }, { scale: 1 }] },
  '70%': { opacity: 0.5, transform: [{ translateY: -59 }, { translateX: 5 }, { scale: 0.8 }] },
  '100%': { opacity: 0, transform: [{ translateY: -84 }, { translateX: 2 }, { scale: 0.5 }] },
});
const sparks = [
  { x: -29, delay: -220, duration: 2100 },
  { x: 27, delay: -1350, duration: 2400 },
  { x: -43, delay: -790, duration: 2600 },
  { x: 42, delay: -1850, duration: 2300 },
  { x: -13, delay: -1130, duration: 2700 },
  { x: 13, delay: -420, duration: 2200 },
] as const;
const easeInOut = cubicBezier(0.77, 0, 0.175, 1);

/** Decorative only: growing the flame never changes the water goal or streak rules. */
export function StreakFlame({ streak }: { streak: number }) {
  const initiallyReduced = useReducedMotion();
  const [reducedMotion, setReducedMotion] = useState(initiallyReduced);
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');

  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));

  useEffect(() => {
    const motionSubscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    const appSubscription = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => {
      motionSubscription.remove();
      appSubscription.remove();
    };
  }, []);

  // Bounded milestones: a long streak becomes richer, never an ever-growing effect.
  const level = streak >= 30 ? 5 : streak >= 14 ? 4 : streak >= 7 ? 3 : streak >= 3 ? 2 : streak > 0 ? 1 : 0;
  const active = level > 0;
  const moving = active && focused && foreground && !reducedMotion;
  const size = active ? 72 + level * 8 : 80;

  return (
    <View style={styles.stage} pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {active && (
        <View style={[styles.glowStrength, { opacity: 0.18 + level * 0.07 }]}>
          <Animated.View style={[
            styles.glow,
            moving && {
              animationName: glowBreath,
              animationDuration: 2600,
              animationIterationCount: 'infinite',
              animationTimingFunction: easeInOut,
            },
          ]} />
        </View>
      )}

      {moving && sparks.slice(0, level + 1).map((spark, index) => (
        <Animated.View key={spark.x} style={[
          styles.spark,
          {
            left: 74 + spark.x,
            backgroundColor: index % 2 ? colors.primary : colors.progressLight,
            animationName: sparkRise,
            animationDuration: spark.duration,
            animationDelay: spark.delay,
            animationIterationCount: 'infinite',
            animationTimingFunction: 'linear',
          },
        ]} />
      ))}

      <Animated.View style={[
        styles.flame,
        { width: size, height: size },
        moving && {
          animationName: flameFlicker,
          animationDuration: 1800 - level * 100,
          animationIterationCount: 'infinite',
          animationTimingFunction: easeInOut,
        },
      ]}>
        {level >= 3 && (
          <>
            <View style={[styles.wisp, { left: -size * 0.12, transform: [{ rotate: '-22deg' }] }]}>
              <FireSimple size={size * 0.7} color={colors.progressLight} weight="fill" />
            </View>
            <View style={[styles.wisp, { right: -size * 0.12, transform: [{ rotate: '22deg' }] }]}>
              <FireSimple size={size * 0.7} color={colors.progressLight} weight="fill" />
            </View>
          </>
        )}
        <FireSimple size={size} color={colors.primary} weight={active ? 'fill' : 'regular'} />
        {active && (
          <Animated.View style={[
            styles.core,
            { bottom: size * 0.11 },
            moving && {
              animationName: innerFlicker,
              animationDuration: 1100,
              animationIterationCount: 'infinite',
              animationTimingFunction: easeInOut,
            },
          ]}>
            <FireSimple size={size * 0.58} color={colors.progressLight} weight="fill" />
            <View style={[styles.heart, { bottom: size * 0.04 }]}>
              <FireSimple size={size * 0.29} color={colors.textInverse} weight="fill" />
            </View>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { width: 148, height: 148, alignItems: 'center', justifyContent: 'flex-end' },
  glowStrength: { position: 'absolute', bottom: 4, alignSelf: 'center' },
  glow: {
    width: 94, height: 94, borderRadius: 47,
    backgroundColor: colors.progressLight,
    boxShadow: `0 0 32px 16px ${colors.progressLight}`,
  },
  flame: { alignItems: 'center', justifyContent: 'flex-end' },
  core: { position: 'absolute', alignItems: 'center' },
  heart: { position: 'absolute' },
  wisp: { position: 'absolute', bottom: 3, opacity: 0.55 },
  spark: { position: 'absolute', bottom: 42, width: 4, height: 8, borderRadius: 3, opacity: 0 },
});
