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
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors, radius, shadows, useResolvedColorScheme } from '@/theme';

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
  intensity = 75,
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
  const scheme = useResolvedColorScheme();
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

  // Crisp luminous specular Liquid Glass fallback on Web & Android (highly visible in BOTH Light and Dark mode!)
  const borderColor = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.92)';
  const surfaceBg =
    tintColor ??
    (isDark ? 'rgba(20, 29, 38, 0.68)' : 'rgba(255, 255, 255, 0.50)');

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          {
            borderRadius: cornerRadius,
            backgroundColor: surfaceBg,
            backgroundImage: isDark
              ? 'linear-gradient(155deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.01) 48%, rgba(45,212,191,0.04) 100%)'
              : 'linear-gradient(145deg, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.44) 45%, rgba(204,251,241,0.28) 100%)',
            borderWidth: 1,
            borderColor,
            boxShadow: isDark
              ? '0 10px 32px rgba(0, 0, 0, 0.40), inset 0 1px 0 rgba(255,255,255,0.16), inset 0 -1px 0 rgba(0,0,0,0.22)'
              : '0 12px 34px rgba(13, 124, 115, 0.12), 0 2px 8px rgba(15, 23, 42, 0.05), inset 0 1.5px 0 rgba(255,255,255,0.98), inset 0 -1px 0 rgba(13,124,115,0.06)',
            backdropFilter: 'blur(26px) saturate(190%)',
          } as ViewStyle,
          style,
        ]}>
        {children}
      </View>
    );
  }

  return (
    <View
      style={{
        borderRadius: cornerRadius,
        borderCurve: 'continuous',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor,
        boxShadow: isDark
          ? '0 8px 24px rgba(0, 0, 0, 0.36)'
          : '0 10px 28px rgba(13, 124, 115, 0.13), 0 2px 6px rgba(15, 23, 42, 0.05)',
      }}>
      <BlurView
        tint={isDark ? 'systemMaterialDark' : 'systemChromeMaterialLight'}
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
