import { getMonthBounds, nowIsoLocal } from '@/utils/date';
import { getWebStore, saveWebStore, type WebTransaction } from '../web-store';
import type { SaveTransactionInput, TransactionFilter, TransactionRow } from './transactions-repo';

function hydrate(t: WebTransaction): TransactionRow {
  const store = getWebStore();
  const cat = t.category_id ? store.categories.find((c) => c.id === t.category_id) : undefined;
  const acc = store.accounts.find((a) => a.id === t.account_id);
  const toAcc = t.to_account_id ? store.accounts.find((a) => a.id === t.to_account_id) : undefined;
  return {
    ...t,
    category_name: cat?.name ?? null,
    category_icon: cat?.icon ?? null,
    category_color: cat?.color ?? null,
    account_name: acc?.name ?? 'Compte',
    to_account_name: toAcc?.name ?? null,
  };
}

export async function listTransactions(filter: TransactionFilter = {}): Promise<TransactionRow[]> {
  const store = getWebStore();
  const bounds = filter.monthKey ? getMonthBounds(filter.monthKey) : null;
  const q = filter.search?.trim().toLowerCase() ?? '';

  const rows = store.transactions
    .filter((t) => {
      if (bounds && (t.occurred_at < bounds.start || t.occurred_at > bounds.end)) return false;
      if (filter.type && filter.type !== 'all' && t.type !== filter.type) return false;
      if (filter.accountId && t.account_id !== filter.accountId && t.to_account_id !== filter.accountId) return false;
      if (filter.categoryId && t.category_id !== filter.categoryId) return false;
      if (q) {
        const h = hydrate(t);
        const hay = `${h.description} ${h.note} ${h.raw_transcript ?? ''} ${h.category_name ?? ''} ${h.account_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.id - a.id);

  const limited = filter.limit ? rows.slice(0, filter.limit) : rows;
  return limited.map(hydrate);
}

export async function getTransactionById(id: number): Promise<TransactionRow | null> {
  const store = getWebStore();
  const found = store.transactions.find((t) => t.id === id);
  return found ? hydrate(found) : null;
}

export async function createTransaction(input: SaveTransactionInput): Promise<number> {
  const store = getWebStore();
  const now = nowIsoLocal();
  const id = store.nextId++;
  store.transactions.push({
    id,
    type: input.type,
    amount: Math.round(input.amount),
    description: input.description.trim() || 'Transaction',
    note: (input.note ?? '').trim(),
    category_id: input.type === 'transfer' ? null : (input.categoryId ?? null),
    account_id: input.accountId,
    to_account_id: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
    occurred_at: input.occurredAt,
    source: input.source ?? 'manual',
    raw_transcript: input.rawTranscript ?? null,
    receipt_uri: input.receiptUri ?? null,
    recurring_rule_id: input.recurringRuleId ?? null,
    created_at: now,
    updated_at: now,
  });
  saveWebStore(store);
  return id;
}

export async function createTransactionsBatch(inputs: SaveTransactionInput[]): Promise<number[]> {
  const ids: number[] = [];
  for (const input of inputs) {
    ids.push(await createTransaction(input));
  }
  return ids;
}

export async function updateTransaction(id: number, input: SaveTransactionInput): Promise<void> {
  const store = getWebStore();
  const t = store.transactions.find((x) => x.id === id);
  if (!t) return;
  t.type = input.type;
  t.amount = Math.round(input.amount);
  t.description = input.description.trim() || 'Transaction';
  t.note = (input.note ?? '').trim();
  t.category_id = input.type === 'transfer' ? null : (input.categoryId ?? null);
  t.account_id = input.accountId;
  t.to_account_id = input.type === 'transfer' ? (input.toAccountId ?? null) : null;
  t.occurred_at = input.occurredAt;
  t.receipt_uri = input.receiptUri ?? null;
  t.updated_at = nowIsoLocal();
  saveWebStore(store);
}

export async function deleteTransaction(id: number): Promise<void> {
  const store = getWebStore();
  store.transactions = store.transactions.filter((t) => t.id !== id);
  saveWebStore(store);
}
