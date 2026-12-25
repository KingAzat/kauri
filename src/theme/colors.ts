import { Color } from 'expo-router';
import { Platform, useColorScheme } from 'react-native';

export const WEB_PALETTES = {
  light: {
    label: '#0F172A',
    secondaryLabel: '#475569',
    tertiaryLabel: '#94A3B8',
    separator: '#E2E8F0',
    systemBackground: '#FFFFFF',
    groupedBackground: '#F1F5F9',
    secondarySurface: '#FFFFFF',
    tertiarySurface: '#E2E8F0',
    tint: '#0F766E',
  },
  dark: {
    label: '#F8FAFC',
    secondaryLabel: '#94A3B8',
    tertiaryLabel: '#64748B',
    separator: 'rgba(255, 255, 255, 0.12)',
    systemBackground: '#0B1117',
    groupedBackground: '#0B1117',
    secondarySurface: '#141D26',
    tertiarySurface: 'rgba(255, 255, 255, 0.10)',
    tint: '#2DD4BF',
  },
} as const;

export function applyWebThemeVars(scheme: 'light' | 'dark') {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const p = WEB_PALETTES[scheme];
  const root = document.documentElement;
  root.style.setProperty('--kauri-label', p.label);
  root.style.setProperty('--kauri-secondary-label', p.secondaryLabel);
  root.style.setProperty('--kauri-tertiary-label', p.tertiaryLabel);
  root.style.setProperty('--kauri-separator', p.separator);
  root.style.setProperty('--kauri-system-bg', p.systemBackground);
  root.style.setProperty('--kauri-grouped-bg', p.groupedBackground);
  root.style.setProperty('--kauri-secondary-surface', p.secondarySurface);
  root.style.setProperty('--kauri-tertiary-surface', p.tertiarySurface);
  root.style.setProperty('--kauri-tint', p.tint);
  root.style.colorScheme = scheme;
  document.body.style.backgroundColor = p.groupedBackground;
  document.body.style.color = p.label;
}

export const colors = {
  label: Platform.select({
    ios: Color.ios.label,
    android: Color.android.dynamic.onSurface,
    web: 'var(--kauri-label, #0F172A)',
    default: '#0F172A',
  })!,
  secondaryLabel: Platform.select({
    ios: Color.ios.secondaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    web: 'var(--kauri-secondary-label, #475569)',
    default: '#475569',
  })!,
  tertiaryLabel: Platform.select({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.dynamic.outline,
    web: 'var(--kauri-tertiary-label, #94A3B8)',
    default: '#94A3B8',
  })!,
  separator: Platform.select({
    ios: Color.ios.separator,
    android: Color.android.dynamic.outlineVariant,
    web: 'var(--kauri-separator, #E2E8F0)',
    default: '#E2E8F0',
  })!,
  systemBackground: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.dynamic.surface,
    web: 'var(--kauri-system-bg, #FFFFFF)',
    default: '#FFFFFF',
  })!,
  groupedBackground: Platform.select({
    ios: Color.ios.systemGroupedBackground,
    android: Color.android.dynamic.surfaceContainerLowest,
    web: 'var(--kauri-grouped-bg, #F1F5F9)',
    default: '#F1F5F9',
  })!,
  secondarySurface: Platform.select({
    ios: Color.ios.secondarySystemGroupedBackground,
    android: Color.android.dynamic.surfaceContainerLow,
    web: 'var(--kauri-secondary-surface, #FFFFFF)',
    default: '#FFFFFF',
  })!,
  tertiarySurface: Platform.select({
    ios: Color.ios.tertiarySystemFill,
    android: Color.android.dynamic.surfaceVariant,
    web: 'var(--kauri-tertiary-surface, #E2E8F0)',
    default: '#E2E8F0',
  })!,
  tint: Platform.select({
    ios: Color.ios.systemBlue,
    android: Color.android.dynamic.primary,
    web: 'var(--kauri-tint, #0F766E)',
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
    cardBorder: '#E2E8F0',
    chartTrack: '#E2E8F0',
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
    cardBorder: '#273240',
    chartTrack: '#263241',
  },
} as const;

export function useBrandColors() {
  const scheme = useColorScheme();
  return brandPalette[scheme === 'dark' ? 'dark' : 'light'];
}
