import { Text, View } from 'react-native';

import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { AppIcon } from './app-icon';
import { Button } from './button';

export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const brand = useBrandColors();

  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.xl,
        paddingHorizontal: spacing.lg,
        gap: spacing.smd,
      }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radius.full,
          backgroundColor: brand.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <AppIcon name={icon} size={26} color={brand.primary} />
      </View>
      <Text style={[type.sectionTitle, { textAlign: 'center', color: colors.label }]}>{title}</Text>
      <Text style={[type.subhead, { textAlign: 'center', maxWidth: 280 }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} size="sm" style={{ marginTop: spacing.xs }} />
      ) : null}
    </View>
  );
}
