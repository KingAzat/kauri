import { View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadows, spacing } from '@/theme';

export function Card({
  children,
  padded = true,
  style,
}: {
  children: React.ReactNode;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.secondarySurface,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          padding: padded ? spacing.md : 0,
          boxShadow: shadows.card,
        },
        style,
      ]}>
      {children}
    </View>
  );
}
