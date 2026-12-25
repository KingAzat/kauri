import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius, spacing, type, useBrandColors, useResolvedColorScheme } from '@/theme';
import { AppIcon } from './app-icon';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['bio', '0', 'back'],
] as const;

export function PinPad({
  title,
  subtitle,
  errorMessage,
  showBiometric = false,
  onBiometricPress,
  onComplete,
}: {
  title: string;
  subtitle?: string;
  errorMessage?: string | null;
  showBiometric?: boolean;
  onBiometricPress?: () => void;
  onComplete: (pin: string) => void | Promise<boolean | void>;
}) {
  const brand = useBrandColors();
  const isDark = useResolvedColorScheme() === 'dark';
  const [digits, setDigits] = useState('');
  const shakeX = useSharedValue(0);

  const triggerShake = () => {
    shakeX.set(
      withSequence(
        withTiming(-10, { duration: 48, easing: Easing.out(Easing.quad) }),
        withTiming(10, { duration: 64 }),
        withTiming(-7, { duration: 56 }),
        withTiming(7, { duration: 56 }),
        withTiming(0, { duration: 48 })
      )
    );
  };

  useEffect(() => {
    if (errorMessage) {
      triggerShake();
    }
  }, [errorMessage]);

  const dotsStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.get() }],
  }));

  const handleDigit = async (d: string) => {
    if (digits.length >= 4) return;
    if (process.env.EXPO_OS === 'ios') {
      Haptics.selectionAsync();
    }
    const next = `${digits}${d}`;
    setDigits(next);

    if (next.length === 4) {
      const result = await onComplete(next);
      if (result === false) {
        if (process.env.EXPO_OS === 'ios') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
        triggerShake();
      }
      setTimeout(() => setDigits(''), 140);
    }
  };

  const handleBack = () => {
    if (digits.length === 0) return;
    if (process.env.EXPO_OS === 'ios') {
      Haptics.selectionAsync();
    }
    setDigits((prev) => prev.slice(0, -1));
  };

  const keyBg = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.65)';
  const keyBorder = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.92)';

  return (
    <View style={{ alignItems: 'center', gap: spacing.lg, width: '100%', maxWidth: 320 }}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={[type.title, { textAlign: 'center', color: colors.label }]}>{title}</Text>
        {subtitle ? (
          <Text style={[type.subhead, { textAlign: 'center', maxWidth: 260 }]}>{subtitle}</Text>
        ) : null}
      </View>

      {/* 4 animated PIN dots */}
      <Animated.View style={[{ flexDirection: 'row', gap: 18 }, dotsStyle]}>
        {[0, 1, 2, 3].map((idx) => {
          const filled = idx < digits.length;
          return (
            <View
              key={idx}
              style={{
                width: 16,
                height: 16,
                borderRadius: radius.full,
                borderWidth: 2,
                borderColor: errorMessage ? brand.expense : filled ? brand.primary : colors.tertiaryLabel,
                backgroundColor: errorMessage
                  ? filled
                    ? brand.expense
                    : 'transparent'
                  : filled
                    ? brand.primary
                    : 'transparent',
              }}
            />
          );
        })}
      </Animated.View>

      <View style={{ minHeight: 20, justifyContent: 'center' }}>
        {errorMessage ? (
          <Text style={[type.caption, { color: brand.expense, fontWeight: '600', textAlign: 'center' }]}>
            {errorMessage}
          </Text>
        ) : null}
      </View>

      {/* Tactile 3x4 keypad */}
      <View style={{ gap: 14, width: '100%' }}>
        {KEYS.map((row, rIdx) => (
          <View
            key={rIdx}
            style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
            {row.map((k) => {
              if (k === 'bio') {
                if (!showBiometric || !onBiometricPress) {
                  return <View key="bio-empty" style={{ width: 68, height: 68 }} />;
                }
                return (
                  <Pressable
                    key="bio"
                    accessibilityRole="button"
                    accessibilityLabel="Déverrouiller par biométrie"
                    onPress={onBiometricPress}
                    style={({ pressed }) => ({
                      width: 68,
                      height: 68,
                      borderRadius: radius.full,
                      backgroundColor: brand.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? 0.72 : 1,
                    })}>
                    <AppIcon name="lock.open.fill" size={24} color={brand.primary} />
                  </Pressable>
                );
              }

              if (k === 'back') {
                return (
                  <Pressable
                    key="back"
                    accessibilityRole="button"
                    accessibilityLabel="Effacer"
                    onPress={handleBack}
                    style={({ pressed }) => ({
                      width: 68,
                      height: 68,
                      borderRadius: radius.full,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? 0.5 : digits.length > 0 ? 1 : 0.35,
                    })}>
                    <AppIcon name="chevron.left" size={24} color={colors.label} />
                  </Pressable>
                );
              }

              return (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityLabel={k}
                  onPress={() => handleDigit(k)}
                  style={({ pressed }) => ({
                    width: 68,
                    height: 68,
                    borderRadius: radius.full,
                    backgroundColor: keyBg,
                    borderWidth: 1,
                    borderColor: keyBorder,
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: [{ scale: pressed ? 0.92 : 1 }],
                    opacity: pressed ? 0.8 : 1,
                  })}>
                  <Text
                    style={{
                      fontSize: 26,
                      fontWeight: '600',
                      color: colors.label,
                      fontVariant: ['tabular-nums'],
                    }}>
                    {k}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
