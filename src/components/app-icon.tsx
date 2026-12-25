import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { type ColorValue, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

const SF_TO_MATERIAL: Record<string, MaterialIconName> = {
  // Navigation & actions
  'house.fill': 'home',
  'list.bullet': 'receipt-long',
  'chart.bar.fill': 'bar-chart',
  'chart.pie.fill': 'pie-chart',
  'wallet.pass.fill': 'account-balance-wallet',
  gear: 'settings',
  gearshape: 'settings',
  'gearshape.fill': 'settings',
  plus: 'add',
  'plus.circle.fill': 'add-circle',
  xmark: 'close',
  'xmark.circle.fill': 'cancel',
  checkmark: 'check',
  'checkmark.circle.fill': 'check-circle',
  'chevron.left': 'chevron-left',
  'chevron.right': 'chevron-right',
  'chevron.down': 'expand-more',
  trash: 'delete',
  pencil: 'edit',
  magnifyingglass: 'search',
  mic: 'mic',
  'mic.fill': 'mic',
  'stop.fill': 'stop',
  'waveform': 'graphic-eq',
  'arrow.left.arrow.right': 'swap-horiz',
  'arrow.up.right': 'north-east',
  'arrow.down.left': 'south-west',
  'arrow.clockwise': 'refresh',
  'square.and.arrow.up': 'share',
  'square.and.arrow.down': 'download',
  'exclamationmark.triangle.fill': 'warning',
  'info.circle.fill': 'info',
  'slider.horizontal.3': 'tune',
  'calendar': 'calendar-today',
  'lock.fill': 'lock',
  'lock.open.fill': 'lock-open',
  'eye.fill': 'visibility',
  'eye.slash.fill': 'visibility-off',
  'shield.fill': 'shield',
  'bell.fill': 'notifications',
  'bell.badge.fill': 'notifications-active',
  'photo.fill': 'photo',
  'camera.fill': 'photo-camera',
  'doc.on.doc': 'content-copy',
  'paperclip': 'attach-file',
  'arrow.right': 'arrow-forward',
  'target': 'track-changes',
  'sparkles': 'auto-awesome',
  'doc.text.fill': 'description',
  'tag.fill': 'label',
  'pause.fill': 'pause',
  'play.fill': 'play-arrow',
  // Accounts
  banknote: 'payments',
  'banknote.fill': 'payments',
  iphone: 'smartphone',
  'building.columns': 'account-balance',
  'building.columns.fill': 'account-balance',
  creditcard: 'credit-card',
  'creditcard.fill': 'credit-card',
  piggybank: 'savings',
  'piggybank.fill': 'savings',
  // Categories
  'cart.fill': 'shopping-cart',
  'fork.knife': 'restaurant',
  'car.fill': 'directions-car',
  'fuelpump.fill': 'local-gas-station',
  'bolt.fill': 'bolt',
  wifi: 'wifi',
  'cross.case.fill': 'local-pharmacy',
  'graduationcap.fill': 'school',
  'tshirt.fill': 'checkroom',
  'gamecontroller.fill': 'sports-esports',
  'heart.fill': 'favorite',
  repeat: 'repeat',
  'ellipsis.circle.fill': 'more-horiz',
  'briefcase.fill': 'work',
  'arrow.uturn.left.circle.fill': 'undo',
  'gift.fill': 'card-giftcard',
  'chart.line.uptrend.xyaxis': 'trending-up',
};

export function AppIcon({
  name,
  size = 22,
  color = colors.label,
  style,
}: {
  name: string;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}) {
  if (process.env.EXPO_OS === 'ios') {
    return (
      <SymbolView
        name={name as SFSymbol}
        tintColor={color as string}
        resizeMode="scaleAspectFit"
        style={[{ width: size, height: size }, style]}
      />
    );
  }
  const mdName = SF_TO_MATERIAL[name] ?? 'circle';
  return <MaterialIcons name={mdName} size={size} color={color as string} style={style as never} />;
}
