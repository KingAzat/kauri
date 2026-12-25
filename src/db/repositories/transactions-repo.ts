import { getMonthBounds, nowIsoLocal } from '@/utils/date';
import { getDatabase } from '../client';

export type TxType = 'expense' | 'income' | 'transfer';
export type TxSource = 'manual' | 'voice_ai' | 'voice_local' | 'recurring';

export interface TransactionRow {
  id: number;
  type: TxType;
  amount: number;
  description: string;
  note: string;
  category_id: number | null;
  account_id: number;
  to_account_id: number | null;
  occurred_at: string;
  source: TxSource;
  raw_transcript: string | null;
  receipt_uri: string | null;
  recurring_rule_id: number | null;
  created_at: string;
  updated_at: string;
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
  account_name: string;
  to_account_name: string | null;
}

export interface TransactionFilter {
  monthKey?: string;
  type?: TxType | 'all';
  accountId?: number | null;
  categoryId?: number | null;
  search?: string;
  limit?: number;
}

const SELECT_WITH_JOINS = `
  SELECT
    t.*,
    c.name AS category_name,
    c.icon AS category_icon,
    c.color AS category_color,
    a.name AS account_name,
    ta.name AS to_account_name
  FROM transactions t
  LEFT JOIN categories c ON c.id = t.category_id
  INNER JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts ta ON ta.id = t.to_account_id
`;

export async function listTransactions(filter: TransactionFilter = {}): Promise<TransactionRow[]> {
  const db = await getDatabase();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filter.monthKey) {
    const { start, end } = getMonthBounds(filter.monthKey);
    clauses.push('t.occurred_at >= ? AND t.occurred_at <= ?');
    params.push(start, end);
  }
  if (filter.type && filter.type !== 'all') {
    clauses.push('t.type = ?');
    params.push(filter.type);
  }
  if (filter.accountId) {
    clauses.push('(t.account_id = ? OR t.to_account_id = ?)');
    params.push(filter.accountId, filter.accountId);
  }
  if (filter.categoryId) {
    clauses.push('t.category_id = ?');
    params.push(filter.categoryId);
  }
  if (filter.search && filter.search.trim().length > 0) {
    const q = `%${filter.search.trim()}%`;
    clauses.push(
      '(t.description LIKE ? OR t.note LIKE ? OR COALESCE(t.raw_transcript, \'\') LIKE ? OR COALESCE(c.name, \'\') LIKE ? OR a.name LIKE ?)'
    );
    params.push(q, q, q, q, q);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const limitSql = filter.limit ? `LIMIT ${Math.max(1, Math.floor(filter.limit))}` : '';

  return db.getAllAsync<TransactionRow>(
    `${SELECT_WITH_JOINS} ${where} ORDER BY t.occurred_at DESC, t.id DESC ${limitSql}`,
    params
  );
}

export async function getTransactionById(id: number): Promise<TransactionRow | null> {
  const db = await getDatabase();
  return db.getFirstAsync<TransactionRow>(`${SELECT_WITH_JOINS} WHERE t.id = ?`, [id]);
}

export interface SaveTransactionInput {
  type: TxType;
  amount: number;
  description: string;
  note?: string;
  categoryId?: number | null;
  accountId: number;
  toAccountId?: number | null;
  occurredAt: string;
  source?: TxSource;
  rawTranscript?: string | null;
  receiptUri?: string | null;
  recurringRuleId?: number | null;
}

export async function createTransaction(input: SaveTransactionInput): Promise<number> {
  const db = await getDatabase();
  const now = nowIsoLocal();
  const res = await db.runAsync(
    `INSERT INTO transactions
      (type, amount, description, note, category_id, account_id, to_account_id, occurred_at, source, raw_transcript, receipt_uri, recurring_rule_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.type,
      Math.round(input.amount),
      input.description.trim() || 'Transaction',
      (input.note ?? '').trim(),
      input.type === 'transfer' ? null : (input.categoryId ?? null),
      input.accountId,
      input.type === 'transfer' ? (input.toAccountId ?? null) : null,
      input.occurredAt,
      input.source ?? 'manual',
      input.rawTranscript ?? null,
      input.receiptUri ?? null,
      input.recurringRuleId ?? null,
      now,
      now,
    ]
  );
  return Number(res.lastInsertRowId);
}

export async function createTransactionsBatch(inputs: SaveTransactionInput[]): Promise<number[]> {
  const db = await getDatabase();
  const ids: number[] = [];
  const now = nowIsoLocal();
  await db.withTransactionAsync(async () => {
    for (const input of inputs) {
      const res = await db.runAsync(
        `INSERT INTO transactions
          (type, amount, description, note, category_id, account_id, to_account_id, occurred_at, source, raw_transcript, receipt_uri, recurring_rule_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.type,
          Math.round(input.amount),
          input.description.trim() || 'Transaction',
          (input.note ?? '').trim(),
          input.type === 'transfer' ? null : (input.categoryId ?? null),
          input.accountId,
          input.type === 'transfer' ? (input.toAccountId ?? null) : null,
          input.occurredAt,
          input.source ?? 'manual',
          input.rawTranscript ?? null,
          input.receiptUri ?? null,
          input.recurringRuleId ?? null,
          now,
          now,
        ]
      );
      ids.push(Number(res.lastInsertRowId));
    }
  });
  return ids;
}

export async function updateTransaction(id: number, input: SaveTransactionInput): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE transactions
     SET type = ?, amount = ?, description = ?, note = ?, category_id = ?, account_id = ?, to_account_id = ?, occurred_at = ?, receipt_uri = ?, updated_at = ?
     WHERE id = ?`,
    [
      input.type,
      Math.round(input.amount),
      input.description.trim() || 'Transaction',
      (input.note ?? '').trim(),
      input.type === 'transfer' ? null : (input.categoryId ?? null),
      input.accountId,
      input.type === 'transfer' ? (input.toAccountId ?? null) : null,
      input.occurredAt,
      input.receiptUri ?? null,
      nowIsoLocal(),
      id,
    ]
  );
}

export async function deleteTransaction(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}
