import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { radius, useBrandColors } from '@/theme';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export function ProgressBar({
  ratio,
  status = 'ok',
  height = 8,
  color,
}: {
  ratio: number;
  status?: 'ok' | 'warning' | 'exceeded';
  height?: number;
  color?: string;
}) {
  const brand = useBrandColors();
  const clamped = Math.max(0, Math.min(1, ratio));
  const progress = useSharedValue(clamped);

  useEffect(() => {
    progress.set(
      withTiming(clamped, {
        duration: 420,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [clamped, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.get() * 100}%`,
  }));

  const fill =
    color ??
    (status === 'exceeded'
      ? brand.expense
      : status === 'warning'
        ? brand.warning
        : brand.income);

  return (
    <View
      style={{
        height,
        borderRadius: radius.full,
        backgroundColor: brand.chartTrack,
        overflow: 'hidden',
      }}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            borderRadius: radius.full,
            backgroundColor: fill,
          },
          fillStyle,
        ]}
      />
    </View>
  );
}
