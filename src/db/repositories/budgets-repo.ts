import { DEFAULT_BUDGET_ALERT_THRESHOLD } from '@/constants';
import { getMonthBounds, shiftMonthKey } from '@/utils/date';
import { getDatabase } from '../client';

export interface BudgetStatusRow {
  id: number;
  category_id: number;
  category_name: string;
  category_icon: string;
  category_color: string;
  month: string;
  amount_limit: number;
  alert_threshold: number;
  spent: number;
  ratio: number;
  status: 'ok' | 'warning' | 'exceeded';
}

export async function listBudgetsForMonth(monthKey: string): Promise<BudgetStatusRow[]> {
  const db = await getDatabase();
  const { start, end } = getMonthBounds(monthKey);
  const rows = await db.getAllAsync<{
    id: number;
    category_id: number;
    category_name: string;
    category_icon: string;
    category_color: string;
    month: string;
    amount_limit: number;
    alert_threshold: number;
    spent: number;
  }>(
    `SELECT
      b.id,
      b.category_id,
      c.name AS category_name,
      c.icon AS category_icon,
      c.color AS category_color,
      b.month,
      b.amount_limit,
      b.alert_threshold,
      COALESCE((
        SELECT SUM(t.amount)
        FROM transactions t
        WHERE t.type = 'expense'
          AND t.category_id = b.category_id
          AND t.occurred_at >= ?
          AND t.occurred_at <= ?
      ), 0) AS spent
     FROM budgets b
     INNER JOIN categories c ON c.id = b.category_id
     WHERE b.month = ?
     ORDER BY (CAST(spent AS REAL) / b.amount_limit) DESC, c.name ASC`,
    [start, end, monthKey]
  );

  return rows.map((r) => {
    const ratio = r.amount_limit > 0 ? r.spent / r.amount_limit : 0;
    const status = ratio >= 1 ? 'exceeded' : ratio >= r.alert_threshold ? 'warning' : 'ok';
    return { ...r, ratio, status };
  });
}

export async function upsertBudget(input: {
  categoryId: number;
  month: string;
  amountLimit: number;
  alertThreshold?: number;
}): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO budgets (category_id, month, amount_limit, alert_threshold)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(category_id, month)
     DO UPDATE SET amount_limit = excluded.amount_limit, alert_threshold = excluded.alert_threshold`,
    [
      input.categoryId,
      input.month,
      Math.round(input.amountLimit),
      input.alertThreshold ?? DEFAULT_BUDGET_ALERT_THRESHOLD,
    ]
  );
}

export async function deleteBudget(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
}

export async function copyBudgetsFromPreviousMonth(targetMonth: string): Promise<number> {
  const db = await getDatabase();
  const prevMonth = shiftMonthKey(targetMonth, -1);
  const prev = await db.getAllAsync<{
    category_id: number;
    amount_limit: number;
    alert_threshold: number;
  }>('SELECT category_id, amount_limit, alert_threshold FROM budgets WHERE month = ?', [prevMonth]);

  if (prev.length === 0) return 0;

  let copied = 0;
  await db.withTransactionAsync(async () => {
    for (const b of prev) {
      const res = await db.runAsync(
        'INSERT OR IGNORE INTO budgets (category_id, month, amount_limit, alert_threshold) VALUES (?, ?, ?, ?)',
        [b.category_id, targetMonth, b.amount_limit, b.alert_threshold]
      );
      copied += res.changes;
    }
  });
  return copied;
}
