import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors, radius, spacing, useBrandColors } from '@/theme';
import { AppIcon } from './app-icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, { py: number; px: number; fontSize: number; icon: number }> = {
  sm: { py: spacing.xs + 2, px: spacing.smd, fontSize: 14, icon: 16 },
  md: { py: spacing.smd, px: spacing.md, fontSize: 16, icon: 18 },
  lg: { py: 14, px: spacing.lg, fontSize: 17, icon: 20 },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const brand = useBrandColors();
  const sz = SIZES[size];

  const palette = {
    primary: { bg: brand.primary, fg: brand.primaryText },
    secondary: { bg: colors.tertiarySurface, fg: colors.label },
    ghost: { bg: 'transparent', fg: brand.primary },
    destructive: { bg: brand.expenseSoft, fg: brand.expense },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: palette.bg,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          paddingVertical: sz.py,
          paddingHorizontal: sz.px,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.fg as string} size="small" />
      ) : (
        <>
          {icon ? <AppIcon name={icon} size={sz.icon} color={palette.fg} /> : null}
          <Text
            style={{
              color: palette.fg,
              fontSize: sz.fontSize,
              fontWeight: '600',
            }}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}
