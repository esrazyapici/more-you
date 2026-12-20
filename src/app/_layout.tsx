import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/constants/theme';
import { NotificationBridge } from '@/notifications';
import { AppStoreProvider, useStore } from '@/store/app-store';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.bg,
    card: colors.bg,
    text: colors.text,
    border: colors.border,
  },
};

function RootStack() {
  const { t } = useStore();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
        headerBackTitle: t.common.back,
        contentStyle: { backgroundColor: colors.bg },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="log" options={{ title: t.log.title }} />
      <Stack.Screen name="mood" options={{ title: t.mood.newTitle, presentation: 'modal' }} />
      <Stack.Screen name="cycle-setup" options={{ title: t.cycleSetup.title }} />
      <Stack.Screen name="invite" options={{ title: t.invite.title }} />
      <Stack.Screen name="privacy" options={{ title: t.privacy.title }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <ThemeProvider value={theme}>
        <StatusBar style="dark" />
        <NotificationBridge />
        <RootStack />
      </ThemeProvider>
    </AppStoreProvider>
  );
}
