import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { colors } from '../design-system/theme/colors';
import { AdaptiveGlassSurface, useLiquidGlass } from './ui/liquid-glass';
import { useTranslation } from '../i18n';

interface Props {
  visible: boolean;
  onClose: () => void;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}

const SHEET_EASING = Easing.bezier(0.32, 0.72, 0, 1);

/** Only the sheet moves. The full-screen dimmer never slides or fades into view. */
export function SettingsSheet({ visible, onClose, style, children }: Props) {
  const glass = useLiquidGlass();
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const [retained, setRetained] = useState(false);
  const presented = visible || retained;
  const translateY = useSharedValue(height);
  const dragStart = useSharedValue(0);
  const finishClosing = useCallback(() => setRetained(false), []);
  const finishDragClosing = useCallback(() => { setRetained(false); onClose(); }, [onClose]);

  useEffect(() => {
    if (!presented) { translateY.set(height); return; }
    translateY.set(withTiming(visible ? 0 : height, {
      duration: visible ? 300 : 240, easing: SHEET_EASING, reduceMotion: ReduceMotion.System,
    }, finished => { if (finished && !visible) scheduleOnRN(finishClosing); }));
  }, [visible, presented, height, translateY, finishClosing]);

  const pan = useMemo(() => Gesture.Pan().activeOffsetY([-5, 5])
    .onStart(() => { cancelAnimation(translateY); dragStart.set(translateY.get()); })
    .onUpdate(event => {
      const next = dragStart.get() + event.translationY;
      translateY.set(next >= 0 ? next : next * 0.15);
    })
    .onEnd(event => {
      if (translateY.get() > 100 || event.velocityY > 500) {
        translateY.set(withSpring(height, { duration: 300, dampingRatio: 1, velocity: event.velocityY,
          overshootClamping: true, reduceMotion: ReduceMotion.System },
        finished => { if (finished) scheduleOnRN(finishDragClosing); }));
      } else {
        translateY.set(withSpring(0, { duration: 300, dampingRatio: 0.8, velocity: event.velocityY,
          reduceMotion: ReduceMotion.System }));
      }
    })
    .onFinalize((_event, success) => {
      if (!success) translateY.set(withSpring(0, { duration: 300, dampingRatio: 1, reduceMotion: ReduceMotion.System }));
    }), [dragStart, finishDragClosing, height, translateY]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.get() }] }));

  return <Modal visible={presented} transparent animationType="none" onRequestClose={onClose}
    onShow={() => { if (visible) setRetained(true); }}>
    <GestureHandlerRootView style={styles.container}>
      <Pressable testID="settings-sheet-backdrop" accessibilityRole="button" accessibilityLabel={t('Kapat')}
        onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: glass ? colors.glassOverlay : colors.overlay }]} />
      <Animated.View style={[style, glass && styles.glass, motion]} accessibilityViewIsModal onAccessibilityEscape={onClose}>
        {glass && <AdaptiveGlassSurface pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glassCorners]} />}
        <GestureDetector gesture={pan}>
          <View style={styles.handleArea}><View style={styles.handle} /></View>
        </GestureDetector>
        {children}
      </Animated.View>
    </GestureHandlerRootView>
  </Modal>;
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  glass: { backgroundColor: 'transparent', borderWidth: 0 },
  glassCorners: { borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  handleArea: { paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.surfaceHighlight, alignSelf: 'center' },
});
