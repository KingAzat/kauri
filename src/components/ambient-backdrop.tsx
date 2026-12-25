import { Platform, StyleSheet, View } from 'react-native';

import { useResolvedColorScheme } from '@/theme';

/**
 * Luminous ambient background light shapes placed behind Liquid Glass surfaces.
 * In Light Mode, soft aqua/emerald/sky orbs make translucent frosted white glass pop
 * with genuine depth and color refraction while keeping text contrast razor sharp.
 */
export function AmbientBackdrop() {
  const scheme = useResolvedColorScheme();
  const isDark = scheme === 'dark';

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: isDark ? '#0B1117' : '#EAF4F4',
          overflow: 'hidden',
        },
      ]}>
      {/* Top-right emerald-teal orb */}
      <View
        style={{
          position: 'absolute',
          top: -80,
          right: -60,
          width: 360,
          height: 360,
          borderRadius: 180,
          backgroundColor: isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(20, 184, 166, 0.28)',
          ...(Platform.OS === 'web' ? { filter: 'blur(72px)' } : {}),
        }}
      />
      {/* Upper-left sky-blue orb */}
      <View
        style={{
          position: 'absolute',
          top: 70,
          left: -90,
          width: 320,
          height: 320,
          borderRadius: 160,
          backgroundColor: isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(56, 189, 248, 0.26)',
          ...(Platform.OS === 'web' ? { filter: 'blur(76px)' } : {}),
        }}
      />
      {/* Lower-center mint/indigo accent orb */}
      <View
        style={{
          position: 'absolute',
          bottom: -110,
          right: '24%',
          width: 340,
          height: 340,
          borderRadius: 170,
          backgroundColor: isDark ? 'rgba(16, 185, 129, 0.11)' : 'rgba(110, 231, 183, 0.24)',
          ...(Platform.OS === 'web' ? { filter: 'blur(82px)' } : {}),
        }}
      />
      {/* Soft top-left lavender-blue highlight for richer Light Mode glass refraction */}
      {!isDark ? (
        <View
          style={{
            position: 'absolute',
            bottom: 120,
            left: '12%',
            width: 240,
            height: 240,
            borderRadius: 120,
            backgroundColor: 'rgba(129, 140, 248, 0.14)',
            ...(Platform.OS === 'web' ? { filter: 'blur(74px)' } : {}),
          }}
        />
      ) : null}
    </View>
  );
}
