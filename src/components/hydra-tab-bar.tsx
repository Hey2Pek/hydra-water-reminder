import { controls } from '../design-system/theme/controls';
import React from 'react';
import { View, Pressable, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import type { Tabs } from 'expo-router';
import { Drop, FireSimple, Plus, ChartBar, Gear } from 'phosphor-react-native';
import { AdaptiveGlassSurface, useLiquidGlass } from './ui/liquid-glass';
import { colors } from '../design-system/theme/colors';
import { glassLayout, spacing, radius } from '../design-system/theme/spacing';
import { useTranslation } from '../i18n';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export function getTabBarGeometry(width: number, insetBottom: number) {
  return { width: Math.max(0, Math.min(width - spacing.md * 2, controls.tabMaxWidth)), bottom: Math.max(insetBottom, spacing.sm) + spacing.xs };
}
const icons = { index: Drop, streak: FireSimple, 'add-placeholder': Plus, analytics: ChartBar, settings: Gear };
const labels = { index: 'Su', streak: 'Seri', 'add-placeholder': 'Ekle', analytics: 'Analiz', settings: 'Ayarlar' };

export function HydraTabBar({ state, navigation }: BottomTabBarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const glass = useLiquidGlass();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const geometry = getTabBarGeometry(width, insets.bottom);
  return <View pointerEvents="box-none" testID="tab-bar-wrapper" style={{ position: 'absolute', left: 0, right: 0, bottom: geometry.bottom, alignItems: 'center' }}>
    <AdaptiveGlassSurface effectStyle="clear" testID="centered-tab-bar" style={{ width: geometry.width, height: glassLayout.tabHeight,
      borderRadius: radius.full, backgroundColor: colors.tabBarBackground, borderWidth: 1, borderColor: colors.border,
      boxShadow: glass ? undefined : controls.chromeShadow }}>
      <View style={{ flexDirection: 'row', height: '100%', alignItems: 'center', paddingHorizontal: spacing.sm, gap: spacing.xs }}>
        {state.routes.map((route, index) => {
          const Icon = icons[route.name as keyof typeof icons];
          if (!Icon) return null;
          const action = route.name === 'add-placeholder';
          const selected = !action && state.index === index;
          const color = action ? colors.textInverse : selected ? colors.tabBarActive : colors.tabBarInactive;
          return <Pressable key={route.key} accessibilityRole="button" accessibilityLabel={t(labels[route.name as keyof typeof labels])}
            accessibilityState={{ selected }} testID={'tab-' + route.name} onPress={() => {
              if (action) { router.push('/add-water'); return; }
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!selected && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            }} onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            style={({ pressed }) => ({ flex: 1, minHeight: controls.actionHeight, alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
              borderRadius: radius.full, backgroundColor: pressed ? colors.primaryMuted : 'transparent' })}>
            <View style={{ width: glassLayout.tabActionSize, height: glassLayout.tabActionSize, borderRadius: radius.full,
              alignItems: 'center', justifyContent: 'center', backgroundColor: action ? colors.primary : 'transparent' }}>
              <Icon size={action ? 32 : 28} color={color} weight={action ? 'bold' : selected ? 'fill' : 'regular'} />
            </View>
          </Pressable>;
        })}
      </View>
    </AdaptiveGlassSurface>
  </View>;
}
