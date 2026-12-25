import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LockScreen } from '@/components/lock-screen';
import { OnboardingSheet } from '@/components/onboarding-sheet';
import { FinanceProvider, useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { authenticateUser, isBiometricAvailable } from '@/services/biometrics';
import { applyWebThemeVars } from '@/theme/colors';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { ready, initError } = useFinanceData();
  const [settings] = useSettings();
  const [locked, setLocked] = useState(false);

  const attemptUnlock = useCallback(async () => {
    const ok = await authenticateUser();
    if (ok) setLocked(false);
  }, []);

  useEffect(() => {
    if (ready || initError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready, initError]);

  useEffect(() => {
    if (!ready || !settings.biometricLock) return;
    let mounted = true;
    isBiometricAvailable().then((avail) => {
      if (avail && mounted) {
        setLocked(true);
        attemptUnlock();
      }
    });
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' && settings.biometricLock) {
        setLocked(true);
      }
    });
    return () => {
      mounted = false;
      sub.remove();
    };
  }, [ready, settings.biometricLock, attemptUnlock]);

  if (ready && !settings.onboardingDone) {
    return <OnboardingSheet onDone={() => {}} />;
  }

  if (locked) {
    return <LockScreen onUnlock={attemptUnlock} />;
  }

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="voice"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.85, 1],
          title: 'Commande vocale',
        }}
      />
      <Stack.Screen
        name="transaction-form"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.92, 1],
          title: 'Nouvelle opération',
        }}
      />
      <Stack.Screen
        name="account-form"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.82, 1],
          title: 'Compte',
        }}
      />
      <Stack.Screen
        name="budget-form"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.75, 1],
          title: 'Budget',
        }}
      />
      <Stack.Screen
        name="goal-form"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.88, 1],
          title: 'Objectif d’épargne',
        }}
      />
      <Stack.Screen
        name="recurring-form"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.88, 1],
          title: 'Règle récurrente',
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          presentation: 'modal',
          title: 'Réglages',
        }}
      />
      <Stack.Screen
        name="categories"
        options={{
          presentation: 'modal',
          title: 'Catégories',
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    applyWebThemeVars(scheme);
  }, [scheme]);

  // Apply synchronously on web first render to avoid flash of mismatched colors
  applyWebThemeVars(scheme);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <StatusBar style="auto" />
        <FinanceProvider>
          <RootNavigator />
        </FinanceProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
