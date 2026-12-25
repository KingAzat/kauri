import type { AccountType, CurrencyCode } from '@/constants';
import { nowIsoLocal } from '@/utils/date';
import { getWebStore, saveWebStore } from '../web-store';
import type { AccountRow } from './accounts-repo';

function computeBalance(accountId: number, initial: number): number {
  const store = getWebStore();
  let bal = initial;
  for (const t of store.transactions) {
    if (t.account_id === accountId && t.type === 'income') bal += t.amount;
    if (t.account_id === accountId && t.type === 'expense') bal -= t.amount;
    if (t.account_id === accountId && t.type === 'transfer') bal -= t.amount;
    if (t.to_account_id === accountId && t.type === 'transfer') bal += t.amount;
  }
  return bal;
}

export async function listAccounts(includeArchived = false): Promise<AccountRow[]> {
  const store = getWebStore();
  return store.accounts
    .filter((a) => includeArchived || a.archived === 0)
    .map((a) => ({ ...a, balance: computeBalance(a.id, a.initial_balance) }))
    .sort((a, b) => a.archived - b.archived || a.id - b.id);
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
  const store = getWebStore();
  const id = store.nextId++;
  store.accounts.push({
    id,
    name: input.name.trim(),
    type: input.type,
    initial_balance: Math.round(input.initialBalance),
    currency: input.currency,
    color: input.color,
    icon: input.icon,
    archived: 0,
    created_at: nowIsoLocal(),
  });
  saveWebStore(store);
  return id;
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
  const store = getWebStore();
  const acc = store.accounts.find((a) => a.id === id);
  if (!acc) return;
  acc.name = input.name.trim();
  acc.type = input.type;
  acc.initial_balance = Math.round(input.initialBalance);
  acc.color = input.color;
  acc.icon = input.icon;
  acc.archived = input.archived ? 1 : 0;
  saveWebStore(store);
}

export async function setAccountArchived(id: number, archived: boolean): Promise<void> {
  const store = getWebStore();
  const acc = store.accounts.find((a) => a.id === id);
  if (!acc) return;
  acc.archived = archived ? 1 : 0;
  saveWebStore(store);
}

export async function deleteAccountIfEmpty(id: number): Promise<boolean> {
  const store = getWebStore();
  const used =
    store.transactions.some((t) => t.account_id === id || t.to_account_id === id) ||
    store.recurring_rules.some((r) => r.account_id === id || r.to_account_id === id);
  if (used) return false;
  store.accounts = store.accounts.filter((a) => a.id !== id);
  saveWebStore(store);
  return true;
}
