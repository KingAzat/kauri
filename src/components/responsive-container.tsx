import { View, type StyleProp, type ViewStyle, useWindowDimensions } from 'react-native';

import { spacing } from '@/theme';

export const BREAKPOINTS = {
  compact: 380,
  tablet: 768,
  desktop: 1080,
} as const;

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isCompact = width < BREAKPOINTS.compact;
  const isTablet = width >= BREAKPOINTS.tablet;
  const isDesktop = width >= BREAKPOINTS.desktop;
  const isLandscape = width > height;
  const maxWidth = isDesktop ? 1040 : isTablet ? 860 : width;
  const horizontalPadding = isTablet ? spacing.lg : isCompact ? spacing.smd : spacing.md;
  const contentWidth = Math.min(width, maxWidth) - horizontalPadding * 2;

  return {
    width,
    height,
    isCompact,
    isTablet,
    isDesktop,
    isLandscape,
    maxWidth,
    horizontalPadding,
    contentWidth,
  };
}

export function ResponsiveContainer({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { maxWidth, horizontalPadding } = useResponsive();
  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth,
          alignSelf: 'center',
          paddingHorizontal: horizontalPadding,
        },
        style,
      ]}>
      {children}
    </View>
  );
}
