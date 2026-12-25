import type { TextStyle } from 'react-native';

import { colors } from './colors';

export const type = {
  heroAmount: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
    color: colors.label,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.label,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.label,
  },
  body: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.label,
  },
  bodyMedium: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.label,
  },
  subhead: {
    fontSize: 14,
    fontWeight: '400',
    color: colors.secondaryLabel,
  },
  subheadStrong: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.label,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.secondaryLabel,
  },
  amount: {
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: colors.label,
  },
} as const satisfies Record<string, TextStyle>;
