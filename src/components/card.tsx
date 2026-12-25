import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useResolvedColorScheme } from '@/theme';

export function Card({
  children,
  padded = true,
  style,
}: {
  children: React.ReactNode;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const isDark = useResolvedColorScheme() === 'dark';

  return (
    <View
      style={[
        {
          backgroundColor: isDark ? 'rgba(20, 29, 38, 0.80)' : 'rgba(255, 255, 255, 0.68)',
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          padding: padded ? spacing.md : 0,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.88)',
          boxShadow: isDark
            ? '0 4px 16px rgba(0, 0, 0, 0.24)'
            : '0 6px 20px rgba(13, 124, 115, 0.07), 0 1px 3px rgba(15, 23, 42, 0.04), inset 0 1px 0 rgba(255,255,255,0.9)',
          ...(Platform.OS === 'web' ? { backdropFilter: 'blur(18px) saturate(160%)' } : {}),
        } as ViewStyle,
        style,
      ]}>
      {children}
    </View>
  );
}
