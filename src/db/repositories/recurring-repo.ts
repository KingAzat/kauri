import type { RecurringFrequency } from '@/constants';
import { nowIsoLocal } from '@/utils/date';
import { getDatabase } from '../client';
import type { TxType } from './transactions-repo';

export interface RecurringRuleRow {
  id: number;
  title: string;
  type: TxType;
  amount: number;
  category_id: number | null;
  account_id: number;
  to_account_id: number | null;
  frequency: RecurringFrequency;
  interval_count: number;
  day_of_month: number | null;
  start_date: string;
  next_due_date: string;
  end_date: string | null;
  active: number;
  created_at: string;
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
  account_name: string;
}

export async function listRecurringRules(): Promise<RecurringRuleRow[]> {
  const db = await getDatabase();
  return db.getAllAsync<RecurringRuleRow>(
    `SELECT
      r.*,
      c.name AS category_name,
      c.icon AS category_icon,
      c.color AS category_color,
      a.name AS account_name
     FROM recurring_rules r
     LEFT JOIN categories c ON c.id = r.category_id
     INNER JOIN accounts a ON a.id = r.account_id
     ORDER BY r.active DESC, r.next_due_date ASC`
  );
}

export async function getRecurringRuleById(id: number): Promise<RecurringRuleRow | null> {
  const db = await getDatabase();
  return db.getFirstAsync<RecurringRuleRow>(
    `SELECT
      r.*,
      c.name AS category_name,
      c.icon AS category_icon,
      c.color AS category_color,
      a.name AS account_name
     FROM recurring_rules r
     LEFT JOIN categories c ON c.id = r.category_id
     INNER JOIN accounts a ON a.id = r.account_id
     WHERE r.id = ?`,
    [id]
  );
}

export interface SaveRecurringInput {
  title: string;
  type: TxType;
  amount: number;
  categoryId?: number | null;
  accountId: number;
  toAccountId?: number | null;
  frequency: RecurringFrequency;
  intervalCount?: number;
  dayOfMonth?: number | null;
  startDate: string;
  endDate?: string | null;
  active?: boolean;
}

export async function createRecurringRule(input: SaveRecurringInput): Promise<number> {
  const db = await getDatabase();
  const dayOfMonth =
    input.frequency === 'monthly'
      ? (input.dayOfMonth ?? Number(input.startDate.slice(8, 10))) || 1
      : null;

  const res = await db.runAsync(
    `INSERT INTO recurring_rules
      (title, type, amount, category_id, account_id, to_account_id, frequency, interval_count, day_of_month, start_date, next_due_date, end_date, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.title.trim(),
      input.type,
      Math.round(input.amount),
      input.type === 'transfer' ? null : (input.categoryId ?? null),
      input.accountId,
      input.type === 'transfer' ? (input.toAccountId ?? null) : null,
      input.frequency,
      Math.max(1, input.intervalCount ?? 1),
      dayOfMonth,
      input.startDate,
      input.startDate,
      input.endDate ?? null,
      input.active === false ? 0 : 1,
      nowIsoLocal(),
    ]
  );
  return Number(res.lastInsertRowId);
}

export async function updateRecurringRule(id: number, input: SaveRecurringInput): Promise<void> {
  const db = await getDatabase();
  const dayOfMonth =
    input.frequency === 'monthly'
      ? (input.dayOfMonth ?? Number(input.startDate.slice(8, 10))) || 1
      : null;

  await db.runAsync(
    `UPDATE recurring_rules
     SET title = ?, type = ?, amount = ?, category_id = ?, account_id = ?, to_account_id = ?,
         frequency = ?, interval_count = ?, day_of_month = ?, start_date = ?, next_due_date = ?,
         end_date = ?, active = ?
     WHERE id = ?`,
    [
      input.title.trim(),
      input.type,
      Math.round(input.amount),
      input.type === 'transfer' ? null : (input.categoryId ?? null),
      input.accountId,
      input.type === 'transfer' ? (input.toAccountId ?? null) : null,
      input.frequency,
      Math.max(1, input.intervalCount ?? 1),
      dayOfMonth,
      input.startDate,
      input.startDate,
      input.endDate ?? null,
      input.active === false ? 0 : 1,
      id,
    ]
  );
}

export async function setRecurringActive(id: number, active: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE recurring_rules SET active = ? WHERE id = ?', [active ? 1 : 0, id]);
}

export async function deleteRecurringRule(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recurring_rules WHERE id = ?', [id]);
}
