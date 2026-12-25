import { Text, View } from 'react-native';

import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { AdaptiveGlass } from './adaptive-glass';
import { AmbientBackdrop } from './ambient-backdrop';
import { AppIcon } from './app-icon';
import { Button } from './button';

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const brand = useBrandColors();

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
          maxWidth: 360,
          padding: spacing.xl,
          alignItems: 'center',
          gap: spacing.md,
        }}>
        <View
          style={{
            width: 68,
            height: 68,
            borderRadius: radius.full,
            backgroundColor: brand.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <AppIcon name="lock.fill" size={30} color={brand.primary} />
        </View>
        <Text style={[type.title, { textAlign: 'center' }]}>Kauri verrouillé</Text>
        <Text style={[type.subhead, { textAlign: 'center' }]}>
          Authentifiez-vous pour accéder à vos soldes et transactions.
        </Text>
        <Button
          title="Déverrouiller"
          icon="lock.open.fill"
          size="lg"
          style={{ alignSelf: 'stretch', marginTop: spacing.xs }}
          onPress={onUnlock}
        />
      </AdaptiveGlass>
    </View>
  );
}
