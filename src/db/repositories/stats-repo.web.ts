import { getMonthBounds, getRecentMonthKeys } from '@/utils/date';
import { getWebStore } from '../web-store';
import type { CategoryBreakdownItem, MonthlySeriesPoint, MonthTotals } from './stats-repo';

export async function getMonthTotals(monthKey: string): Promise<MonthTotals> {
  const store = getWebStore();
  const { start, end } = getMonthBounds(monthKey);
  let income = 0;
  let expense = 0;
  for (const t of store.transactions) {
    if (t.occurred_at < start || t.occurred_at > end) continue;
    if (t.type === 'income') income += t.amount;
    if (t.type === 'expense') expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

export async function getCategoryBreakdown(
  monthKey: string,
  kind: 'expense' | 'income'
): Promise<CategoryBreakdownItem[]> {
  const store = getWebStore();
  const { start, end } = getMonthBounds(monthKey);
  const sums = new Map<number | null, number>();
  for (const t of store.transactions) {
    if (t.type !== kind || t.occurred_at < start || t.occurred_at > end) continue;
    sums.set(t.category_id, (sums.get(t.category_id) ?? 0) + t.amount);
  }
  const grandTotal = Array.from(sums.values()).reduce((a, b) => a + b, 0);
  return Array.from(sums.entries())
    .map(([categoryId, total]) => {
      const cat = categoryId ? store.categories.find((c) => c.id === categoryId) : undefined;
      return {
        category_id: categoryId,
        category_name: cat?.name ?? 'Sans catégorie',
        category_color: cat?.color ?? '#64748B',
        category_icon: cat?.icon ?? 'ellipsis.circle.fill',
        total,
        share: grandTotal > 0 ? total / grandTotal : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export async function getSixMonthSeries(endMonthKey: string): Promise<MonthlySeriesPoint[]> {
  const keys = getRecentMonthKeys(endMonthKey, 6);
  const out: MonthlySeriesPoint[] = [];
  for (const k of keys) {
    const t = await getMonthTotals(k);
    out.push({ monthKey: k, ...t });
  }
  return out;
}

export async function getBalanceTrendPoints(
  endMonthKey: string
): Promise<{ label: string; balance: number }[]> {
  const store = getWebStore();
  const baseInitial = store.accounts
    .filter((a) => a.archived === 0)
    .reduce((s, a) => s + a.initial_balance, 0);
  const keys = getRecentMonthKeys(endMonthKey, 6);
  return keys.map((k) => {
    const { end } = getMonthBounds(k);
    let net = 0;
    for (const t of store.transactions) {
      if (t.occurred_at > end) continue;
      if (t.type === 'income') net += t.amount;
      if (t.type === 'expense') net -= t.amount;
    }
    return { label: k, balance: baseInitial + net };
  });
}
