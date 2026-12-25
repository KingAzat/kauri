import { Pressable, Text, View } from 'react-native';

import type { CurrencyCode } from '@/constants';
import type { TransactionRow } from '@/db/repositories/transactions-repo';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { formatTimeShort } from '@/utils/date';
import { AmountText } from './amount-text';
import { AppIcon } from './app-icon';

export function TransactionRowItem({
  item,
  currency,
  onPress,
  showSeparator = false,
}: {
  item: TransactionRow;
  currency: CurrencyCode;
  onPress?: () => void;
  showSeparator?: boolean;
}) {
  const brand = useBrandColors();

  const iconName =
    item.type === 'transfer'
      ? 'arrow.left.arrow.right'
      : (item.category_icon ?? (item.type === 'income' ? 'arrow.down.left' : 'arrow.up.right'));
  const iconBg =
    item.type === 'transfer'
      ? brand.transferSoft
      : `${item.category_color ?? (item.type === 'income' ? brand.income : brand.expense)}22`;
  const iconFg =
    item.type === 'transfer'
      ? brand.transfer
      : (item.category_color ?? (item.type === 'income' ? brand.income : brand.expense));

  const subtitle =
    item.type === 'transfer'
      ? `${item.account_name} → ${item.to_account_name ?? ''}`
      : [item.category_name ?? 'Sans catégorie', item.account_name].join(' · ');

  const sourceLabel =
    item.source === 'voice_ai' || item.source === 'voice_local'
      ? 'mic.fill'
      : item.source === 'recurring'
        ? 'repeat'
        : null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.description}, ${item.amount}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.smd,
        paddingHorizontal: spacing.md,
        gap: spacing.smd,
        backgroundColor: pressed ? colors.tertiarySurface : 'transparent',
        borderBottomWidth: showSeparator ? 0.5 : 0,
        borderBottomColor: colors.separator,
      })}>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          backgroundColor: iconBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <AppIcon name={iconName} size={20} color={iconFg} />
      </View>

      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Text numberOfLines={1} style={[type.bodyMedium, { flexShrink: 1 }]}>
            {item.description}
          </Text>
          {sourceLabel ? <AppIcon name={sourceLabel} size={12} color={colors.tertiaryLabel} /> : null}
          {item.receipt_uri ? <AppIcon name="paperclip" size={12} color={colors.tertiaryLabel} /> : null}
        </View>
        <Text numberOfLines={1} style={type.caption}>
          {subtitle}
        </Text>
      </View>

      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <AmountText
          amount={item.amount}
          currency={currency}
          mode={item.type}
          style={type.amount}
        />
        <Text style={[type.caption, { color: colors.tertiaryLabel }]}>
          {formatTimeShort(item.occurred_at)}
        </Text>
      </View>
    </Pressable>
  );
}
