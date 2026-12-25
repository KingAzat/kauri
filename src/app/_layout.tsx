import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LockScreen } from '@/components/lock-screen';
import { OnboardingSheet } from '@/components/onboarding-sheet';
import { FinanceProvider, useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { authenticateUser, isBiometricAvailable } from '@/services/biometrics';
import { hasPinConfigured } from '@/services/pin-security';
import { applyWebThemeVars, useResolvedColorScheme } from '@/theme/colors';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { ready, initError } = useFinanceData();
  const [settings] = useSettings();
  const [locked, setLocked] = useState(false);
  const [bioReady, setBioReady] = useState(false);
  const initialLockCheckedRef = useRef(false);

  const attemptBiometricUnlock = useCallback(async () => {
    const ok = await authenticateUser();
    if (ok) setLocked(false);
  }, []);

  useEffect(() => {
    if (ready || initError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready, initError]);

  useEffect(() => {
    if (!ready) return;
    let mounted = true;

    (async () => {
      const [pinExists, bioAvail] = await Promise.all([
        hasPinConfigured(),
        isBiometricAvailable(),
      ]);
      if (!mounted) return;
      setBioReady(bioAvail && settings.biometricLock);

      // Lock only on cold launch, never immediately mid-session when the user enables PIN in Settings.
      if (!initialLockCheckedRef.current) {
        initialLockCheckedRef.current = true;
        const shouldLock = (settings.pinEnabled && pinExists) || (settings.biometricLock && bioAvail);
        if (shouldLock) {
          setLocked(true);
          if (settings.biometricLock && bioAvail) {
            attemptBiometricUnlock();
          }
        }
      }
    })();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' && (settings.pinEnabled || settings.biometricLock)) {
        setLocked(true);
      }
    });
    return () => {
      mounted = false;
      sub.remove();
    };
  }, [ready, settings.pinEnabled, settings.biometricLock, attemptBiometricUnlock]);

  if (ready && !settings.onboardingDone) {
    return <OnboardingSheet onDone={() => {}} />;
  }

  if (locked) {
    return (
      <LockScreen
        showBiometric={bioReady}
        onBiometricUnlock={attemptBiometricUnlock}
        onPinUnlock={() => setLocked(false)}
      />
    );
  }

  return (
    <Stack screenOptions={{ animation: 'fade_from_bottom' }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen
        name="voice"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.88, 1],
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
        name="pin-setup"
        options={{
          presentation: 'modal',
          title: 'Sécurité PIN',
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

function ThemedRoot() {
  const scheme = useResolvedColorScheme();

  useEffect(() => {
    applyWebThemeVars(scheme);
  }, [scheme]);

  applyWebThemeVars(scheme);

  const navTheme =
    scheme === 'dark'
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            background: '#0B1117',
            card: '#0F1620',
            text: '#F8FAFC',
            border: 'rgba(255,255,255,0.10)',
            primary: '#2DD4BF',
          },
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            background: '#EAF4F4',
            card: 'rgba(255,255,255,0.82)',
            text: '#0F172A',
            border: 'rgba(15,23,42,0.08)',
            primary: '#0D7C73',
          },
        };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <FinanceProvider>
        <RootNavigator />
      </FinanceProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedRoot />
    </GestureHandlerRootView>
  );
}
