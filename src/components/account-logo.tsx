import { Image } from 'expo-image';
import { View } from 'react-native';

import { radius } from '@/theme';
import { AppIcon } from './app-icon';

const WAVE_LOGO = require('@/assets/images/wallets/wave.jpg');
const ORANGE_MONEY_LOGO = require('@/assets/images/wallets/orange-money.png');

export function resolveWalletLogo(name: string): number | null {
  const norm = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (norm.includes('wave')) return WAVE_LOGO;
  if (norm.includes('orange money') || norm.includes('orange') || norm === 'om' || norm.startsWith('om ')) {
    return ORANGE_MONEY_LOGO;
  }
  return null;
}

export function AccountLogo({
  name,
  icon,
  color,
  size = 36,
  borderRadius,
}: {
  name: string;
  icon: string;
  color: string;
  size?: number;
  borderRadius?: number;
}) {
  const logo = resolveWalletLogo(name);
  const br = borderRadius ?? (size <= 24 ? radius.sm - 2 : radius.sm + 2);

  if (logo) {
    return (
      <Image
        source={logo}
        contentFit="cover"
        style={{
          width: size,
          height: size,
          borderRadius: br,
        }}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: br,
        borderCurve: 'continuous',
        backgroundColor: `${color}22`,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <AppIcon name={icon} size={Math.round(size * 0.52)} color={color} />
    </View>
  );
}
