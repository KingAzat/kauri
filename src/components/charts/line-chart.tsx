import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import type { CurrencyCode } from '@/constants';
import { colors, spacing, type, useBrandColors } from '@/theme';
import { formatMoney } from '@/utils/currency';
import { formatMonthShort } from '@/utils/date';

export interface LinePoint {
  label: string;
  balance: number;
}

export function BalanceLineChart({
  data,
  currency,
  width = 320,
  height = 150,
}: {
  data: LinePoint[];
  currency: CurrencyCode;
  width?: number;
  height?: number;
}) {
  const brand = useBrandColors();

  if (data.length === 0) return null;

  const minVal = Math.min(...data.map((d) => d.balance));
  const maxVal = Math.max(...data.map((d) => d.balance));
  const span = Math.max(1, maxVal - minVal);
  const padTop = 14;
  const padBottom = 14;
  const padX = 12;
  const usableW = Math.max(1, width - padX * 2);
  const usableH = Math.max(1, height - padTop - padBottom);

  const coords = data.map((p, idx) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * usableW;
    const y = padTop + (1 - (p.balance - minVal) / span) * usableH;
    return { x, y, ...p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padBottom} L ${coords[0].x.toFixed(1)} ${height - padBottom} Z`
      : '';

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={[type.caption, { fontVariant: ['tabular-nums'] }]}>
          Min : {formatMoney(minVal, currency, { compact: true })}
        </Text>
        <Text style={[type.caption, { fontVariant: ['tabular-nums'] }]}>
          Max : {formatMoney(maxVal, currency, { compact: true })}
        </Text>
      </View>

      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={brand.primary} stopOpacity="0.25" />
            <Stop offset="1" stopColor={brand.primary} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        <Line
          x1={padX}
          y1={height - padBottom}
          x2={width - padX}
          y2={height - padBottom}
          stroke={brand.chartTrack}
          strokeWidth={1}
        />

        {areaPath ? <Path d={areaPath} fill="url(#balanceGrad)" /> : null}
        <Path
          d={linePath}
          stroke={brand.primary}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {coords.map((c) => (
          <Circle
            key={c.label}
            cx={c.x}
            cy={c.y}
            r={3.5}
            fill={brand.primary}
          />
        ))}
      </Svg>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        {data.map((d) => (
          <Text key={d.label} style={[type.caption, { color: colors.secondaryLabel }]}>
            {formatMonthShort(d.label)}
          </Text>
        ))}
      </View>
    </View>
  );
}
