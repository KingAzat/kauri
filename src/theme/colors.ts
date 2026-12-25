import { Color } from 'expo-router';
import { Platform, useColorScheme } from 'react-native';

import { useSettings } from '@/hooks/use-settings';

export const PALETTES = {
  light: {
    label: '#0F172A',
    secondaryLabel: '#475569',
    tertiaryLabel: '#64748B',
    separator: 'rgba(15, 23, 42, 0.10)',
    systemBackground: '#F4F9F9',
    groupedBackground: '#EBF4F4',
    secondarySurface: 'rgba(255, 255, 255, 0.78)',
    tertiarySurface: 'rgba(15, 23, 42, 0.065)',
    tint: '#0D7C73',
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

export const WEB_PALETTES = PALETTES;

export function applyWebThemeVars(scheme: 'light' | 'dark') {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const p = PALETTES[scheme];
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

export function useResolvedColorScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const [settings] = useSettings();
  if (settings.themeMode === 'light') return 'light';
  if (settings.themeMode === 'dark') return 'dark';
  return system === 'dark' ? 'dark' : 'light';
}

export function useThemeColors() {
  const scheme = useResolvedColorScheme();
  return PALETTES[scheme];
}

// Note: On Android 10 (API 29), Material You dynamic colors (API 31+) don't exist;
// using Color.android.material static values prevents missing/unexpected colors on older Android.
export const colors = {
  label: Platform.select({
    ios: Color.ios.label,
    android: Color.android.material.onSurface,
    web: 'var(--kauri-label, #0F172A)',
    default: '#0F172A',
  })!,
  secondaryLabel: Platform.select({
    ios: Color.ios.secondaryLabel,
    android: Color.android.material.onSurfaceVariant,
    web: 'var(--kauri-secondary-label, #475569)',
    default: '#475569',
  })!,
  tertiaryLabel: Platform.select({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.material.outline,
    web: 'var(--kauri-tertiary-label, #64748B)',
    default: '#64748B',
  })!,
  separator: Platform.select({
    ios: Color.ios.separator,
    android: Color.android.material.outlineVariant,
    web: 'var(--kauri-separator, rgba(15, 23, 42, 0.10))',
    default: '#E2E8F0',
  })!,
  systemBackground: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.material.surface,
    web: 'var(--kauri-system-bg, #F4F9F9)',
    default: '#F4F9F9',
  })!,
  groupedBackground: Platform.select({
    ios: Color.ios.systemGroupedBackground,
    android: Color.android.material.surfaceContainerLowest,
    web: 'var(--kauri-grouped-bg, #EBF4F4)',
    default: '#EBF4F4',
  })!,
  secondarySurface: Platform.select({
    ios: Color.ios.secondarySystemGroupedBackground,
    android: Color.android.material.surfaceContainerLow,
    web: 'var(--kauri-secondary-surface, rgba(255, 255, 255, 0.78))',
    default: '#FFFFFF',
  })!,
  tertiarySurface: Platform.select({
    ios: Color.ios.tertiarySystemFill,
    android: Color.android.material.surfaceVariant,
    web: 'var(--kauri-tertiary-surface, rgba(15, 23, 42, 0.065))',
    default: '#E2E8F0',
  })!,
  tint: Platform.select({
    ios: Color.ios.systemBlue,
    android: '#0D7C73',
    web: 'var(--kauri-tint, #0D7C73)',
    default: '#0D7C73',
  })!,
  onTint: '#FFFFFF',
};

const brandPalette = {
  light: {
    primary: '#0D7C73',
    primarySoft: 'rgba(13, 124, 115, 0.13)',
    primaryText: '#FFFFFF',
    income: '#059669',
    incomeSoft: 'rgba(5, 150, 105, 0.13)',
    expense: '#DC2626',
    expenseSoft: 'rgba(220, 38, 38, 0.12)',
    transfer: '#2563EB',
    transferSoft: 'rgba(37, 99, 235, 0.12)',
    warning: '#D97706',
    warningSoft: 'rgba(217, 119, 6, 0.14)',
    cardBorder: 'rgba(255, 255, 255, 0.90)',
    chartTrack: 'rgba(15, 23, 42, 0.09)',
  },
  dark: {
    primary: '#2DD4BF',
    primarySoft: 'rgba(45, 212, 191, 0.18)',
    primaryText: '#042F2E',
    income: '#34D399',
    incomeSoft: 'rgba(52, 211, 153, 0.16)',
    expense: '#F87171',
    expenseSoft: 'rgba(248, 113, 113, 0.16)',
    transfer: '#60A5FA',
    transferSoft: 'rgba(96, 165, 250, 0.16)',
    warning: '#FBBF24',
    warningSoft: 'rgba(251, 191, 36, 0.16)',
    cardBorder: 'rgba(255, 255, 255, 0.12)',
    chartTrack: 'rgba(255, 255, 255, 0.10)',
  },
} as const;

export function useBrandColors() {
  const scheme = useResolvedColorScheme();
  return brandPalette[scheme];
}
