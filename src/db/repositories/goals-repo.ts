import { nowIsoLocal } from '@/utils/date';
import { getDatabase } from '../client';

export interface SavingsGoalRow {
  id: number;
  title: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  color: string;
  icon: string;
  account_id: number | null;
  created_at: string;
  account_name: string | null;
  ratio: number;
}

export async function listSavingsGoals(): Promise<SavingsGoalRow[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Omit<SavingsGoalRow, 'ratio'>>(
    `SELECT g.*, a.name AS account_name
     FROM savings_goals g
     LEFT JOIN accounts a ON a.id = g.account_id
     ORDER BY (CAST(g.current_amount AS REAL) / g.target_amount) DESC, g.id ASC`
  );
  return rows.map((r) => ({
    ...r,
    ratio: r.target_amount > 0 ? Math.min(1, r.current_amount / r.target_amount) : 0,
  }));
}

export async function getSavingsGoalById(id: number): Promise<SavingsGoalRow | null> {
  const all = await listSavingsGoals();
  return all.find((g) => g.id === id) ?? null;
}

export async function createSavingsGoal(input: {
  title: string;
  targetAmount: number;
  currentAmount?: number;
  targetDate?: string | null;
  color: string;
  icon: string;
  accountId?: number | null;
}): Promise<number> {
  const db = await getDatabase();
  const res = await db.runAsync(
    `INSERT INTO savings_goals (title, target_amount, current_amount, target_date, color, icon, account_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.title.trim(),
      Math.round(input.targetAmount),
      Math.max(0, Math.round(input.currentAmount ?? 0)),
      input.targetDate ?? null,
      input.color,
      input.icon,
      input.accountId ?? null,
      nowIsoLocal(),
    ]
  );
  return Number(res.lastInsertRowId);
}

export async function updateSavingsGoal(
  id: number,
  input: {
    title: string;
    targetAmount: number;
    currentAmount: number;
    targetDate?: string | null;
    color: string;
    icon: string;
    accountId?: number | null;
  }
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE savings_goals
     SET title = ?, target_amount = ?, current_amount = ?, target_date = ?, color = ?, icon = ?, account_id = ?
     WHERE id = ?`,
    [
      input.title.trim(),
      Math.round(input.targetAmount),
      Math.max(0, Math.round(input.currentAmount)),
      input.targetDate ?? null,
      input.color,
      input.icon,
      input.accountId ?? null,
      id,
    ]
  );
}

export async function contributeToGoal(id: number, deltaMinor: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE savings_goals SET current_amount = MAX(0, current_amount + ?) WHERE id = ?',
    [Math.round(deltaMinor), id]
  );
}

export async function deleteSavingsGoal(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM savings_goals WHERE id = ?', [id]);
}
