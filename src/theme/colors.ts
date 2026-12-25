import { Color } from 'expo-router';
import { Platform, useColorScheme } from 'react-native';

export const colors = {
  label: Platform.select({
    ios: Color.ios.label,
    android: Color.android.dynamic.onSurface,
    default: '#111827',
  })!,
  secondaryLabel: Platform.select({
    ios: Color.ios.secondaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: '#6B7280',
  })!,
  tertiaryLabel: Platform.select({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.dynamic.outline,
    default: '#9CA3AF',
  })!,
  separator: Platform.select({
    ios: Color.ios.separator,
    android: Color.android.dynamic.outlineVariant,
    default: '#E5E7EB',
  })!,
  systemBackground: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.dynamic.surface,
    default: '#FFFFFF',
  })!,
  groupedBackground: Platform.select({
    ios: Color.ios.systemGroupedBackground,
    android: Color.android.dynamic.surfaceContainerLowest,
    default: '#F3F4F6',
  })!,
  secondarySurface: Platform.select({
    ios: Color.ios.secondarySystemGroupedBackground,
    android: Color.android.dynamic.surfaceContainerLow,
    default: '#FFFFFF',
  })!,
  tertiarySurface: Platform.select({
    ios: Color.ios.tertiarySystemFill,
    android: Color.android.dynamic.surfaceVariant,
    default: '#E5E7EB',
  })!,
  tint: Platform.select({
    ios: Color.ios.systemBlue,
    android: Color.android.dynamic.primary,
    default: '#0F766E',
  })!,
  onTint: '#FFFFFF',
};

const brandPalette = {
  light: {
    primary: '#0F766E',
    primarySoft: '#CCFBF1',
    primaryText: '#FFFFFF',
    income: '#0F9D6E',
    incomeSoft: '#DCFCE7',
    expense: '#D9383A',
    expenseSoft: '#FEE2E2',
    transfer: '#2563EB',
    transferSoft: '#DBEAFE',
    warning: '#D97706',
    warningSoft: '#FEF3C7',
    cardBorder: '#E5E7EB',
    chartTrack: '#E5E7EB',
  },
  dark: {
    primary: '#2DD4BF',
    primarySoft: '#134E4A',
    primaryText: '#042F2E',
    income: '#34D399',
    incomeSoft: '#064E3B',
    expense: '#F87171',
    expenseSoft: '#7F1D1D',
    transfer: '#60A5FA',
    transferSoft: '#1E3A8A',
    warning: '#FBBF24',
    warningSoft: '#78350F',
    cardBorder: '#27272A',
    chartTrack: '#27272A',
  },
} as const;

export function useBrandColors() {
  const scheme = useColorScheme();
  return brandPalette[scheme === 'dark' ? 'dark' : 'light'];
}
