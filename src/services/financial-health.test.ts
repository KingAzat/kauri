import { describe, expect, it } from 'vitest';

import { computeFinancialHealth, monthlyNeededForGoal } from './financial-health';

describe('financial health & goals', () => {
  it('computes high score and projection when savings rate is strong', () => {
    const res = computeFinancialHealth({
      income: 400000,
      expense: 100000,
      monthKey: '2026-12',
      referenceDate: new Date(2026, 11, 15, 12, 0, 0),
      exceededBudgetsCount: 0,
      warningBudgetsCount: 0,
    });
    expect(res.score).toBeGreaterThanOrEqual(80);
    expect(res.label).toBe('Excellent');
    expect(res.projectedMonthExpense).toBe(Math.round((100000 / 15) * 31));
  });

  it('penalizes exceeded budgets and deficit', () => {
    const res = computeFinancialHealth({
      income: 100000,
      expense: 140000,
      monthKey: '2026-12',
      referenceDate: new Date(2026, 11, 25, 12, 0, 0),
      exceededBudgetsCount: 2,
      warningBudgetsCount: 1,
    });
    expect(res.score).toBeLessThan(40);
    expect(res.label).toBe('Critique');
  });

  it('computes monthly contribution needed for a savings goal', () => {
    const ref = new Date(2026, 11, 25, 12, 0, 0);
    const needed = monthlyNeededForGoal(300000, '2027-06-25', ref);
    expect(needed).not.toBeNull();
    expect(needed!).toBeGreaterThan(45000);
    expect(needed!).toBeLessThan(55000);
    expect(monthlyNeededForGoal(0, '2027-06-25', ref)).toBeNull();
  });
});
