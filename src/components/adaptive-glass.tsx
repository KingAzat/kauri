import { BlurView } from 'expo-blur';
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  View,
  useColorScheme,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors, radius, shadows } from '@/theme';

function checkGlassSupport(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

export function AdaptiveGlass({
  children,
  style,
  tintColor,
  isInteractive = false,
  intensity = 65,
  cornerRadius = radius.xl,
  solidFallbackColor,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tintColor?: string;
  isInteractive?: boolean;
  intensity?: number;
  cornerRadius?: number;
  solidFallbackColor?: string;
}) {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceTransparencyEnabled?.()
      .then((val) => {
        if (active) setReduceTransparency(!!val);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceTransparencyChanged', (val) => {
      setReduceTransparency(!!val);
    });
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  if (reduceTransparency) {
    return (
      <View
        style={[
          {
            backgroundColor: solidFallbackColor ?? colors.secondarySurface,
            borderRadius: cornerRadius,
            borderCurve: 'continuous',
            boxShadow: shadows.card,
          },
          style,
        ]}>
        {children}
      </View>
    );
  }

  // Native iOS 26+ Liquid Glass (no overflow: 'hidden' so rim highlights & press bulge stay intact)
  if (checkGlassSupport()) {
    return (
      <GlassView
        isInteractive={isInteractive}
        tintColor={tintColor}
        style={[
          {
            borderRadius: cornerRadius,
            borderCurve: 'continuous',
          },
          style,
        ]}>
        {children}
      </GlassView>
    );
  }

  // Cross-platform frosted glass fallback (Web backdrop blur + Android/older iOS BlurView)
  const borderColor = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.68)';
  const surfaceBg =
    tintColor ??
    (isDark ? 'rgba(24, 24, 30, 0.72)' : 'rgba(255, 255, 255, 0.74)');

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          {
            borderRadius: cornerRadius,
            backgroundColor: surfaceBg,
            borderWidth: 1,
            borderColor,
            boxShadow: isDark
              ? '0 8px 32px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255,255,255,0.10)'
              : '0 10px 30px rgba(15, 118, 110, 0.08), inset 0 1px 0 rgba(255,255,255,0.85)',
            // @ts-expect-error backdropFilter is valid on react-native-web
            backdropFilter: 'blur(22px) saturate(160%)',
          },
          style,
        ]}>
        {children}
      </View>
    );
  }

  return (
    <View
      style={[
        {
          borderRadius: cornerRadius,
          borderCurve: 'continuous',
          overflow: 'hidden',
          borderWidth: 1,
          borderColor,
          boxShadow: shadows.raised,
        },
      ]}>
      <BlurView
        tint={isDark ? 'systemMaterialDark' : 'systemMaterialLight'}
        intensity={intensity}
        style={[
          {
            backgroundColor: surfaceBg,
          },
          style,
        ]}>
        {children}
      </BlurView>
    </View>
  );
}
