import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AmbientBackdrop } from '@/components/ambient-backdrop';
import { AppIcon } from '@/components/app-icon';
import { PinPad } from '@/components/pin-pad';
import { useSettings } from '@/hooks/use-settings';
import { clearStoredPin, savePin, verifyStoredPin } from '@/services/pin-security';
import { colors, radius, spacing, useBrandColors } from '@/theme';

type Mode = 'enable' | 'change' | 'disable';

export default function PinSetupRoute() {
  const brand = useBrandColors();
  const params = useLocalSearchParams<{ mode?: Mode; enableBiometric?: string }>();
  const mode: Mode = params.mode ?? 'enable';
  const wantBiometric = params.enableBiometric === '1';

  const [, updateSettings] = useSettings();
  const [step, setStep] = useState<'verify_old' | 'enter_new' | 'confirm_new'>(
    mode === 'enable' ? 'enter_new' : 'verify_old'
  );
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleComplete = async (pin: string) => {
    setError(null);

    if (step === 'verify_old') {
      const ok = await verifyStoredPin(pin);
      if (!ok) {
        setError('Code PIN actuel incorrect.');
        return false;
      }
      if (mode === 'disable') {
        await clearStoredPin();
        updateSettings({ pinEnabled: false, biometricLock: false });
        if (process.env.EXPO_OS === 'ios') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        Alert.alert('Verrouillage désactivé', 'Votre code PIN a été supprimé.');
        router.back();
        return true;
      }
      setStep('enter_new');
      return true;
    }

    if (step === 'enter_new') {
      setFirstPin(pin);
      setStep('confirm_new');
      return true;
    }

    // confirm_new
    if (pin !== firstPin) {
      setError('Les deux codes ne correspondent pas. Recommencez.');
      setFirstPin('');
      setStep('enter_new');
      return false;
    }

    await savePin(pin);
    updateSettings({
      pinEnabled: true,
      ...(mode === 'enable' ? { biometricLock: wantBiometric } : {}),
    });
    if (process.env.EXPO_OS === 'ios') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    Alert.alert(
      'Code PIN configuré',
      wantBiometric
        ? 'Votre code PIN à 4 chiffres et la biométrie sont actifs.'
        : 'Votre code PIN à 4 chiffres protège désormais Kauri.'
    );
    router.back();
    return true;
  };

  const titles = {
    verify_old: mode === 'disable' ? 'Désactiver le verrouillage' : 'Code PIN actuel',
    enter_new: 'Nouveau code PIN',
    confirm_new: 'Confirmer le code PIN',
  };

  const subtitles = {
    verify_old: 'Saisissez votre code PIN actuel pour continuer.',
    enter_new: 'Choisissez 4 chiffres pour sécuriser votre application.',
    confirm_new: 'Répétez les 4 mêmes chiffres pour valider.',
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Sécurité PIN' }} />
      <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
        <AmbientBackdrop />
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.lg,
          }}>
          <AdaptiveGlass
            cornerRadius={radius.xl}
            style={{
              width: '100%',
              maxWidth: 380,
              paddingVertical: spacing.xl,
              paddingHorizontal: spacing.lg,
              alignItems: 'center',
              gap: spacing.md,
            }}>
            <View
              style={{
                width: 58,
                height: 58,
                borderRadius: radius.full,
                backgroundColor: brand.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <AppIcon name="shield.fill" size={26} color={brand.primary} />
            </View>
            <PinPad
              title={titles[step]}
              subtitle={subtitles[step]}
              errorMessage={error}
              onComplete={handleComplete}
            />
          </AdaptiveGlass>
        </ScrollView>
      </View>
    </>
  );
}
