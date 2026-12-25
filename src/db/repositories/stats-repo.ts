import { getMonthBounds, getRecentMonthKeys } from '@/utils/date';
import { getDatabase } from '../client';

export interface MonthTotals {
  income: number;
  expense: number;
  net: number;
}

export interface CategoryBreakdownItem {
  category_id: number | null;
  category_name: string;
  category_color: string;
  category_icon: string;
  total: number;
  share: number;
}

export interface MonthlySeriesPoint {
  monthKey: string;
  income: number;
  expense: number;
  net: number;
}

export async function getMonthTotals(monthKey: string): Promise<MonthTotals> {
  const db = await getDatabase();
  const { start, end } = getMonthBounds(monthKey);
  const row = await db.getFirstAsync<{ income: number; expense: number }>(
    `SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE occurred_at >= ? AND occurred_at <= ?`,
    [start, end]
  );
  const income = row?.income ?? 0;
  const expense = row?.expense ?? 0;
  return { income, expense, net: income - expense };
}

export async function getCategoryBreakdown(
  monthKey: string,
  kind: 'expense' | 'income'
): Promise<CategoryBreakdownItem[]> {
  const db = await getDatabase();
  const { start, end } = getMonthBounds(monthKey);
  const rows = await db.getAllAsync<{
    category_id: number | null;
    category_name: string | null;
    category_color: string | null;
    category_icon: string | null;
    total: number;
  }>(
    `SELECT
      t.category_id,
      c.name AS category_name,
      c.color AS category_color,
      c.icon AS category_icon,
      SUM(t.amount) AS total
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.type = ? AND t.occurred_at >= ? AND t.occurred_at <= ?
     GROUP BY t.category_id
     ORDER BY total DESC`,
    [kind, start, end]
  );

  const grandTotal = rows.reduce((acc, r) => acc + r.total, 0);
  return rows.map((r) => ({
    category_id: r.category_id,
    category_name: r.category_name ?? 'Sans catégorie',
    category_color: r.category_color ?? '#64748B',
    category_icon: r.category_icon ?? 'ellipsis.circle.fill',
    total: r.total,
    share: grandTotal > 0 ? r.total / grandTotal : 0,
  }));
}

export async function getSixMonthSeries(endMonthKey: string): Promise<MonthlySeriesPoint[]> {
  const keys = getRecentMonthKeys(endMonthKey, 6);
  const results: MonthlySeriesPoint[] = [];
  for (const key of keys) {
    const t = await getMonthTotals(key);
    results.push({ monthKey: key, income: t.income, expense: t.expense, net: t.net });
  }
  return results;
}

export async function getBalanceTrendPoints(endMonthKey: string): Promise<
  { label: string; balance: number }[]
> {
  const db = await getDatabase();
  const initRow = await db.getFirstAsync<{ total: number }>(
    'SELECT COALESCE(SUM(initial_balance), 0) AS total FROM accounts WHERE archived = 0'
  );
  const baseInitial = initRow?.total ?? 0;

  const keys = getRecentMonthKeys(endMonthKey, 6);
  const points: { label: string; balance: number }[] = [];

  for (const key of keys) {
    const { end } = getMonthBounds(key);
    const agg = await db.getFirstAsync<{ income: number; expense: number }>(
      `SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
       FROM transactions
       WHERE occurred_at <= ?`,
      [end]
    );
    points.push({
      label: key,
      balance: baseInitial + (agg?.income ?? 0) - (agg?.expense ?? 0),
    });
  }

  return points;
}
