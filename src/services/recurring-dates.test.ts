import { describe, expect, it } from 'vitest';

import { advanceDueDate, computeDueOccurrences } from './recurring-dates';

describe('recurring date engine', () => {
  it('clamps monthly day 31 to end of shorter months and restores 31 afterwards', () => {
    expect(advanceDueDate('2026-01-31', 'monthly', 1, 31)).toBe('2026-02-28');
    expect(advanceDueDate('2026-02-28', 'monthly', 1, 31)).toBe('2026-03-31');
    expect(advanceDueDate('2026-03-31', 'monthly', 1, 31)).toBe('2026-04-30');
    expect(advanceDueDate('2024-01-31', 'monthly', 1, 31)).toBe('2024-02-29');
  });

  it('catches up missed occurrences up to today and respects endDate', () => {
    const res = computeDueOccurrences({
      nextDueDate: '2026-10-05',
      todayKey: '2026-12-25',
      frequency: 'monthly',
      intervalCount: 1,
      dayOfMonth: 5,
    });
    expect(res.dueDates).toEqual(['2026-10-05', '2026-11-05', '2026-12-05']);
    expect(res.newNextDueDate).toBe('2027-01-05');

    const capped = computeDueOccurrences({
      nextDueDate: '2026-10-05',
      todayKey: '2026-12-25',
      endDate: '2026-11-10',
      frequency: 'monthly',
      intervalCount: 1,
      dayOfMonth: 5,
    });
    expect(capped.dueDates).toEqual(['2026-10-05', '2026-11-05']);
  });

  it('is idempotent once nextDueDate is in the future', () => {
    const res = computeDueOccurrences({
      nextDueDate: '2027-01-05',
      todayKey: '2026-12-25',
      frequency: 'monthly',
      intervalCount: 1,
      dayOfMonth: 5,
    });
    expect(res.dueDates).toEqual([]);
    expect(res.newNextDueDate).toBe('2027-01-05');
  });
});
