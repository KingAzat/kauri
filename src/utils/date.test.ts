import { describe, expect, it } from 'vitest';

import {
  formatDayHeading,
  formatMonthLabel,
  getMonthBounds,
  getRecentMonthKeys,
  shiftMonthKey,
} from './date';

describe('date utils', () => {
  it('shifts month keys across year boundaries', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
  });

  it('computes month bounds accurately including leap years', () => {
    expect(getMonthBounds('2024-02')).toEqual({
      start: '2024-02-01T00:00:00',
      end: '2024-02-29T23:59:59',
    });
    expect(getMonthBounds('2026-02')).toEqual({
      start: '2026-02-01T00:00:00',
      end: '2026-02-28T23:59:59',
    });
  });

  it('formats French headings and month labels', () => {
    const ref = new Date(2026, 11, 25, 12, 0, 0);
    expect(formatDayHeading('2026-12-25', ref)).toBe("Aujourd'hui");
    expect(formatDayHeading('2026-12-24', ref)).toBe('Hier');
    expect(formatDayHeading('2026-12-10', ref)).toBe('10 décembre');
    expect(formatMonthLabel('2026-12')).toBe('Décembre 2026');
  });

  it('lists recent month keys in chronological order', () => {
    expect(getRecentMonthKeys('2026-03', 4)).toEqual([
      '2025-12',
      '2026-01',
      '2026-02',
      '2026-03',
    ]);
  });
});
