import { Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import type { CurrencyCode } from '@/constants';
import { colors, spacing, type, useBrandColors } from '@/theme';
import { formatMoney } from '@/utils/currency';
import { formatMonthShort } from '@/utils/date';

export interface BarSeriesPoint {
  monthKey: string;
  income: number;
  expense: number;
}

export function IncomeExpenseBarChart({
  data,
  currency,
  width = 320,
  height = 170,
}: {
  data: BarSeriesPoint[];
  currency: CurrencyCode;
  width?: number;
  height?: number;
}) {
  const brand = useBrandColors();
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.income, d.expense])
  );

  const chartHeight = height - 28;
  const topPad = 8;
  const usableHeight = chartHeight - topPad;
  const groupWidth = width / Math.max(1, data.length);
  const barWidth = Math.min(14, Math.max(8, groupWidth * 0.28));
  const barGap = 4;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: brand.income }} />
            <Text style={type.caption}>Revenus</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: brand.expense }} />
            <Text style={type.caption}>Dépenses</Text>
          </View>
        </View>
        <Text style={[type.caption, { fontVariant: ['tabular-nums'] }]}>
          Max : {formatMoney(maxVal, currency, { compact: true })}
        </Text>
      </View>

      <Svg width={width} height={chartHeight}>
        {[0, 0.5, 1].map((pct) => {
          const y = topPad + usableHeight * pct;
          return (
            <Line
              key={pct}
              x1={0}
              y1={y}
              x2={width}
              y2={y}
              stroke={brand.chartTrack}
              strokeWidth={1}
              strokeDasharray={pct === 1 ? undefined : '3 3'}
            />
          );
        })}

        {data.map((point, idx) => {
          const centerX = idx * groupWidth + groupWidth / 2;
          const incH = point.income > 0 ? Math.max(3, (point.income / maxVal) * usableHeight) : 0;
          const expH = point.expense > 0 ? Math.max(3, (point.expense / maxVal) * usableHeight) : 0;

          return (
            <Rect
              key={`inc-${point.monthKey}`}
              x={centerX - barWidth - barGap / 2}
              y={chartHeight - incH}
              width={barWidth}
              height={incH}
              rx={4}
              fill={brand.income}
            />
          );
        })}

        {data.map((point, idx) => {
          const centerX = idx * groupWidth + groupWidth / 2;
          const expH = point.expense > 0 ? Math.max(3, (point.expense / maxVal) * usableHeight) : 0;

          return (
            <Rect
              key={`exp-${point.monthKey}`}
              x={centerX + barGap / 2}
              y={chartHeight - expH}
              width={barWidth}
              height={expH}
              rx={4}
              fill={brand.expense}
            />
          );
        })}
      </Svg>

      <View style={{ flexDirection: 'row', width }}>
        {data.map((point) => (
          <Text
            key={point.monthKey}
            style={[
              type.caption,
              {
                width: groupWidth,
                textAlign: 'center',
                color: colors.secondaryLabel,
              },
            ]}>
            {formatMonthShort(point.monthKey)}
          </Text>
        ))}
      </View>
    </View>
  );
}
