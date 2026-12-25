import { useEffect } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Gentle entrance transition for top-level screen sections (never for virtualized rows).
 * Uses translateY (plus opacity on non-iOS so native iOS 26 GlassView opacity is never animated).
 */
export function FadeInSection({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const skipOpacity = Platform.OS === 'ios';
  const opacity = useSharedValue(reduced || skipOpacity ? 1 : 0);
  const translateY = useSharedValue(reduced ? 0 : 10);

  useEffect(() => {
    if (reduced) {
      opacity.set(1);
      translateY.set(0);
      return;
    }
    if (!skipOpacity) {
      opacity.set(
        withDelay(
          delay,
          withTiming(1, { duration: 240, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
        )
      );
    }
    translateY.set(
      withDelay(
        delay,
        withTiming(0, { duration: 260, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      )
    );
  }, [delay, opacity, reduced, skipOpacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }],
  }));

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}
