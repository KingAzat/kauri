import type { AccountType, CurrencyCode } from '@/constants';
import { nowIsoLocal } from '@/utils/date';
import { getDatabase } from '../client';

export interface AccountRow {
  id: number;
  name: string;
  type: AccountType;
  initial_balance: number;
  currency: CurrencyCode;
  color: string;
  icon: string;
  archived: number;
  created_at: string;
  balance: number;
}

export async function listAccounts(includeArchived = false): Promise<AccountRow[]> {
  const db = await getDatabase();
  const where = includeArchived ? '' : 'WHERE a.archived = 0';
  return db.getAllAsync<AccountRow>(
    `SELECT
      a.*,
      a.initial_balance
        + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'income'), 0)
        - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'expense'), 0)
        - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'transfer'), 0)
        + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.to_account_id = a.id AND t.type = 'transfer'), 0)
      AS balance
     FROM accounts a
     ${where}
     ORDER BY a.archived ASC, a.id ASC`
  );
}

export async function getAccountById(id: number): Promise<AccountRow | null> {
  const all = await listAccounts(true);
  return all.find((a) => a.id === id) ?? null;
}

export async function createAccount(input: {
  name: string;
  type: AccountType;
  initialBalance: number;
  currency: CurrencyCode;
  color: string;
  icon: string;
}): Promise<number> {
  const db = await getDatabase();
  const res = await db.runAsync(
    `INSERT INTO accounts (name, type, initial_balance, currency, color, icon, archived, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      input.name.trim(),
      input.type,
      Math.round(input.initialBalance),
      input.currency,
      input.color,
      input.icon,
      nowIsoLocal(),
    ]
  );
  return Number(res.lastInsertRowId);
}

export async function updateAccount(
  id: number,
  input: {
    name: string;
    type: AccountType;
    initialBalance: number;
    color: string;
    icon: string;
    archived?: boolean;
  }
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE accounts
     SET name = ?, type = ?, initial_balance = ?, color = ?, icon = ?, archived = ?
     WHERE id = ?`,
    [
      input.name.trim(),
      input.type,
      Math.round(input.initialBalance),
      input.color,
      input.icon,
      input.archived ? 1 : 0,
      id,
    ]
  );
}

export async function setAccountArchived(id: number, archived: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE accounts SET archived = ? WHERE id = ?', [archived ? 1 : 0, id]);
}

export async function deleteAccountIfEmpty(id: number): Promise<boolean> {
  const db = await getDatabase();
  const txCount = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM transactions WHERE account_id = ? OR to_account_id = ?',
    [id, id]
  );
  const recCount = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM recurring_rules WHERE account_id = ? OR to_account_id = ?',
    [id, id]
  );
  if ((txCount?.c ?? 0) > 0 || (recCount?.c ?? 0) > 0) {
    return false;
  }
  await db.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
  return true;
}
