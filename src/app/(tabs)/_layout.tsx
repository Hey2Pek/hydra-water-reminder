import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { colors } from '../../design-system/theme/colors';
import { useAppStore } from '../../store/useAppStore';
import { Drop as DropIcon, FireSimple as FireSimpleIcon, Plus as PlusIcon, ChartBar as ChartBarIcon, Gear as GearIcon } from 'phosphor-react-native';


interface TabIconProps {
  IconComponent: React.ElementType;
  focused: boolean;
}

function TabIcon({ IconComponent, focused }: TabIconProps) {
  const color = focused ? colors.tabBarActive : colors.tabBarInactive;
  return (
    <View style={styles.tabIconContainer}>
      <IconComponent size={28} color={color} weight={focused ? "fill" : "regular"} />
    </View>
  );
}

// ─── Custom + Button (center of tab bar) ─────────────────────
function AddButton() {
  const setShowQuickAddModal = useAppStore((s) => s.setShowQuickAddModal);

  return (
    <TouchableOpacity
      style={styles.addButton}
      onPress={() => setShowQuickAddModal(true)}
      activeOpacity={0.8}
    >
      <View style={styles.addButtonInner}>
        <PlusIcon size={32} color={colors.textInverse} weight="bold" />
      </View>
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.tabBarActive,
        tabBarInactiveTintColor: colors.tabBarInactive,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={DropIcon} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="streak"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={FireSimpleIcon} focused={focused} />
          ),
        }}
      />
      {/* Dummy screen for the center + button */}
      <Tabs.Screen
        name="add-placeholder"
        options={{
          tabBarIcon: () => <AddButton />,
          tabBarLabel: () => null,
          tabBarStyle: styles.tabBar,
          // Don't actually navigate anywhere
        }}
        listeners={{
          tabPress: (e) => {
            // Prevent navigation to this screen
            e.preventDefault();
          },
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={ChartBarIcon} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon IconComponent={GearIcon} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.tabBarBackground,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: Platform.OS === 'ios' ? 88 : 68,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 28 : 8,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Add Button ──
  addButton: {
    position: 'relative',
    top: -22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 8,
    borderWidth: 4,
    borderColor: colors.tabBarBackground,
  },
});
