import { Platform, StyleSheet, View, useColorScheme } from 'react-native';

/**
 * Subtle ambient radial light blobs placed behind scrollable Liquid Glass surfaces
 * so translucency & specular rim highlights read with real depth without hurting legibility.
 */
export function AmbientBackdrop() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={{
          position: 'absolute',
          top: -90,
          right: -70,
          width: 300,
          height: 300,
          borderRadius: 150,
          backgroundColor: isDark ? 'rgba(45, 212, 191, 0.14)' : 'rgba(15, 118, 110, 0.13)',
          ...(Platform.OS === 'web'
            ? {
                filter: 'blur(64px)',
              }
            : {}),
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 90,
          left: -100,
          width: 260,
          height: 260,
          borderRadius: 130,
          backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : 'rgba(14, 165, 233, 0.10)',
          ...(Platform.OS === 'web'
            ? {
                filter: 'blur(68px)',
              }
            : {}),
        }}
      />
    </View>
  );
}
