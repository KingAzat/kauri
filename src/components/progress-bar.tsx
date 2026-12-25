import { View } from 'react-native';

import { radius, useBrandColors } from '@/theme';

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
      <View
        style={{
          height: '100%',
          width: `${clamped * 100}%`,
          borderRadius: radius.full,
          backgroundColor: fill,
        }}
      />
    </View>
  );
}
