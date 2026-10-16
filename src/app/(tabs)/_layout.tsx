import React from 'react';
import { Tabs } from 'expo-router';
import { useTranslation } from '../../i18n';
import { HydraTabBar } from '../../components/hydra-tab-bar';
export default function TabsLayout() {
  const { t } = useTranslation();
  return <Tabs screenOptions={{ headerShown: false, tabBarStyle: { position: 'absolute' } }} tabBar={props => <HydraTabBar {...props} />}>
    <Tabs.Screen name="index" /><Tabs.Screen name="streak" />
    <Tabs.Screen name="add-placeholder" listeners={{ tabPress: event => event.preventDefault() }} />
    <Tabs.Screen name="analytics" /><Tabs.Screen name="settings" options={{ title: t('Ayarlar') }} />
  </Tabs>;
}
