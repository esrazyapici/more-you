import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { Icon } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useStore } from '@/store/app-store';

export default function TabsLayout() {
  const { state, t } = useStore();
  if (!state.setupDone) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSoft,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabs.today,
          tabBarIcon: ({ color }) => <Icon name={{ ios: 'sun.max', android: 'wb_sunny', web: 'wb_sunny' }} color={color} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: t.tabs.calendar,
          tabBarIcon: ({ color }) => (
            <Icon name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profiles"
        options={{
          title: t.tabs.profiles,
          tabBarIcon: ({ color }) => <Icon name={{ ios: 'person.2', android: 'group', web: 'group' }} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t.tabs.settings,
          tabBarIcon: ({ color }) => <Icon name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} color={color} />,
        }}
      />
    </Tabs>
  );
}
