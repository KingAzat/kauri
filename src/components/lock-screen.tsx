import { useState } from 'react';
import { View } from 'react-native';

import { verifyStoredPin } from '@/services/pin-security';
import { colors, radius, spacing, useBrandColors } from '@/theme';
import { AdaptiveGlass } from './adaptive-glass';
import { AmbientBackdrop } from './ambient-backdrop';
import { AppIcon } from './app-icon';
import { PinPad } from './pin-pad';

export function LockScreen({
  showBiometric,
  onBiometricUnlock,
  onPinUnlock,
}: {
  showBiometric: boolean;
  onBiometricUnlock: () => void;
  onPinUnlock: () => void;
}) {
  const brand = useBrandColors();
  const [error, setError] = useState<string | null>(null);

  const handlePinComplete = async (pin: string) => {
    setError(null);
    const ok = await verifyStoredPin(pin);
    if (ok) {
      onPinUnlock();
      return true;
    }
    setError('Code PIN incorrect. Réessayez.');
    return false;
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.groupedBackground,
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.lg,
      }}>
      <AmbientBackdrop />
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
          <AppIcon name="lock.fill" size={26} color={brand.primary} />
        </View>
        <PinPad
          title="Kauri verrouillé"
          subtitle="Entrez votre code PIN à 4 chiffres"
          errorMessage={error}
          showBiometric={showBiometric}
          onBiometricPress={onBiometricUnlock}
          onComplete={handlePinComplete}
        />
      </AdaptiveGlass>
    </View>
  );
}
