import { daysInMonth } from '@/utils/date';

export interface FinancialHealthReport {
  score: number; // 0..100
  label: 'Excellent' | 'Équilibré' | 'Vigilance' | 'Critique';
  tone: 'income' | 'primary' | 'warning' | 'expense';
  projectedMonthExpense: number;
  projectedMonthNet: number;
  savingsRate: number | null;
}

export function computeFinancialHealth(params: {
  income: number;
  expense: number;
  monthKey: string;
  referenceDate?: Date;
  exceededBudgetsCount: number;
  warningBudgetsCount: number;
}): FinancialHealthReport {
  const [y, m] = params.monthKey.split('-').map(Number);
  const totalDays = daysInMonth(y, (m || 1) - 1);
  const ref = params.referenceDate ?? new Date();
  const isCurrentMonth =
    ref.getFullYear() === y && ref.getMonth() + 1 === m;
  const elapsedDays = isCurrentMonth ? Math.max(1, Math.min(totalDays, ref.getDate())) : totalDays;

  const projectedMonthExpense = isCurrentMonth
    ? Math.round((params.expense / elapsedDays) * totalDays)
    : params.expense;
  const projectedMonthNet = params.income - projectedMonthExpense;

  const savingsRate =
    params.income > 0 ? Math.round(((params.income - params.expense) / params.income) * 100) : null;

  let score = 65;
  if (savingsRate !== null) {
    if (savingsRate >= 30) score += 28;
    else if (savingsRate >= 15) score += 18;
    else if (savingsRate >= 5) score += 8;
    else if (savingsRate < 0) score -= 25;
  } else if (params.expense > 0) {
    score -= 10;
  }

  score -= params.exceededBudgetsCount * 14;
  score -= params.warningBudgetsCount * 6;
  score = Math.max(0, Math.min(100, Math.round(score)));

  if (score >= 80) {
    return {
      score,
      label: 'Excellent',
      tone: 'income',
      projectedMonthExpense,
      projectedMonthNet,
      savingsRate,
    };
  }
  if (score >= 60) {
    return {
      score,
      label: 'Équilibré',
      tone: 'primary',
      projectedMonthExpense,
      projectedMonthNet,
      savingsRate,
    };
  }
  if (score >= 40) {
    return {
      score,
      label: 'Vigilance',
      tone: 'warning',
      projectedMonthExpense,
      projectedMonthNet,
      savingsRate,
    };
  }
  return {
    score,
    label: 'Critique',
    tone: 'expense',
    projectedMonthExpense,
    projectedMonthNet,
    savingsRate,
  };
}

export function monthlyNeededForGoal(
  remainingMinor: number,
  targetDateKey: string | null,
  referenceDate: Date = new Date()
): number | null {
  if (!targetDateKey || remainingMinor <= 0) return null;
  const [y, m, d] = targetDateKey.slice(0, 10).split('-').map(Number);
  if (!y || !m) return null;
  const target = new Date(y, m - 1, d || 1, 12, 0, 0);
  const diffDays = Math.ceil((target.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return remainingMinor;
  const months = Math.max(1, diffDays / 30.4375);
  return Math.ceil(remainingMinor / months);
}
