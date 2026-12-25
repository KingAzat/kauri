import { Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import type { CurrencyCode } from '@/constants';
import { colors, type, useBrandColors } from '@/theme';
import { formatMoney } from '@/utils/currency';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  data,
  currency,
  size = 180,
  strokeWidth = 24,
  centerLabel,
}: {
  data: DonutSlice[];
  currency: CurrencyCode;
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
}) {
  const brand = useBrandColors();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = data.reduce((sum, item) => sum + item.value, 0);

  let cumulative = 0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={brand.chartTrack}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {total > 0
            ? data.map((slice, idx) => {
                const fraction = slice.value / total;
                const dashLength = Math.max(0, fraction * circumference - (data.length > 1 ? 2 : 0));
                const offset = -cumulative * circumference;
                cumulative += fraction;
                return (
                  <Circle
                    key={`${slice.label}-${idx}`}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={slice.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${dashLength} ${circumference}`}
                    strokeDashoffset={offset}
                    strokeLinecap="butt"
                    fill="none"
                  />
                );
              })
            : null}
        </G>
      </Svg>

      <View
        style={{
          position: 'absolute',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: strokeWidth + 8,
        }}>
        {centerLabel ? (
          <Text style={[type.caption, { color: colors.secondaryLabel }]}>{centerLabel}</Text>
        ) : null}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            type.sectionTitle,
            { fontVariant: ['tabular-nums'], color: colors.label, textAlign: 'center' },
          ]}>
          {formatMoney(total, currency, { compact: total >= 1_000_000 })}
        </Text>
      </View>
    </View>
  );
}
