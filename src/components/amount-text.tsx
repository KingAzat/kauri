import { Text, type StyleProp, type TextStyle } from 'react-native';

import { getCurrencyConfig } from '@/utils/currency';
import type { CurrencyCode } from '@/constants';
import { useSettings } from '@/hooks/use-settings';
import { colors, useBrandColors } from '@/theme';
import { formatMoney } from '@/utils/currency';

export function AmountText({
  amount,
  currency,
  mode = 'neutral',
  signed = false,
  compact = false,
  forceVisible = false,
  style,
}: {
  amount: number;
  currency: CurrencyCode;
  mode?: 'neutral' | 'expense' | 'income' | 'transfer' | 'auto';
  signed?: boolean;
  compact?: boolean;
  forceVisible?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const brand = useBrandColors();
  const [settings] = useSettings();
  const hidden = settings.privacyMode && !forceVisible;

  let displayAmount = amount;
  let showSign = signed;
  if (mode === 'expense') {
    displayAmount = -Math.abs(amount);
    showSign = false;
  } else if (mode === 'income') {
    displayAmount = Math.abs(amount);
    showSign = true;
  }

  const color =
    mode === 'expense'
      ? brand.expense
      : mode === 'income'
        ? brand.income
        : mode === 'transfer'
          ? brand.transfer
          : mode === 'auto'
            ? amount < 0
              ? brand.expense
              : amount > 0
                ? brand.income
                : colors.label
            : colors.label;

  const cfg = getCurrencyConfig(currency);
  const maskedText = cfg.symbolPosition === 'before' ? `${cfg.symbol}•••••` : `••••• ${cfg.symbol}`;

  return (
    <Text
      selectable={!hidden}
      style={[
        {
          color,
          fontVariant: ['tabular-nums'],
        },
        style,
      ]}>
      {hidden ? maskedText : formatMoney(displayAmount, currency, { signed: showSign, compact })}
    </Text>
  );
}
