import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { usePalette } from '@/components/theme';
import { StoreProvider } from '@/data/store';
import { t } from '@/i18n';

// A deep link from the widget opens a vehicle on top of the vehicles list, so Back leads to the app.
export const unstable_settings = { initialRouteName: 'index' };

export default function RootLayout() {
  const scheme = useColorScheme();
  const p = usePalette();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: p.bg, card: p.surface, text: p.text, border: p.border, primary: p.accent },
  };
  return (
    <ThemeProvider value={theme}>
      <StoreProvider>
        <Stack screenOptions={{ headerTitleStyle: { fontWeight: '700' } }}>
          <Stack.Screen name="index" options={{ title: t('appName') }} />
          <Stack.Screen name="vehicle/[id]" options={{ title: '' }} />
          <Stack.Screen name="vehicle/edit" options={{ title: t('newVehicle'), presentation: 'modal' }} />
          <Stack.Screen name="service" options={{ title: t('newService'), presentation: 'modal' }} />
          <Stack.Screen name="fuel" options={{ title: t('newFuel'), presentation: 'modal' }} />
          <Stack.Screen name="reminder" options={{ title: t('newReminder'), presentation: 'modal' }} />
          <Stack.Screen name="mileage" options={{ title: t('mileageTitle'), presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: t('settings') }} />
        </Stack>
        <StatusBar style="auto" />
      </StoreProvider>
    </ThemeProvider>
  );
}
