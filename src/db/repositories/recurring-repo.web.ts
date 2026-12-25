import { nowIsoLocal } from '@/utils/date';
import { getWebStore, saveWebStore, type WebRecurringRule } from '../web-store';
import type { RecurringRuleRow, SaveRecurringInput } from './recurring-repo';

function hydrate(r: WebRecurringRule): RecurringRuleRow {
  const store = getWebStore();
  const cat = r.category_id ? store.categories.find((c) => c.id === r.category_id) : undefined;
  const acc = store.accounts.find((a) => a.id === r.account_id);
  return {
    ...r,
    category_name: cat?.name ?? null,
    category_icon: cat?.icon ?? null,
    category_color: cat?.color ?? null,
    account_name: acc?.name ?? 'Compte',
  };
}

export async function listRecurringRules(): Promise<RecurringRuleRow[]> {
  const store = getWebStore();
  return store.recurring_rules
    .map(hydrate)
    .sort((a, b) => b.active - a.active || a.next_due_date.localeCompare(b.next_due_date));
}

export async function getRecurringRuleById(id: number): Promise<RecurringRuleRow | null> {
  const store = getWebStore();
  const found = store.recurring_rules.find((r) => r.id === id);
  return found ? hydrate(found) : null;
}

export async function createRecurringRule(input: SaveRecurringInput): Promise<number> {
  const store = getWebStore();
  const id = store.nextId++;
  const dayOfMonth =
    input.frequency === 'monthly'
      ? (input.dayOfMonth ?? Number(input.startDate.slice(8, 10))) || 1
      : null;
  store.recurring_rules.push({
    id,
    title: input.title.trim(),
    type: input.type,
    amount: Math.round(input.amount),
    category_id: input.type === 'transfer' ? null : (input.categoryId ?? null),
    account_id: input.accountId,
    to_account_id: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
    frequency: input.frequency,
    interval_count: Math.max(1, input.intervalCount ?? 1),
    day_of_month: dayOfMonth,
    start_date: input.startDate,
    next_due_date: input.startDate,
    end_date: input.endDate ?? null,
    active: input.active === false ? 0 : 1,
    created_at: nowIsoLocal(),
  });
  saveWebStore(store);
  return id;
}

export async function updateRecurringRule(id: number, input: SaveRecurringInput): Promise<void> {
  const store = getWebStore();
  const r = store.recurring_rules.find((x) => x.id === id);
  if (!r) return;
  r.title = input.title.trim();
  r.type = input.type;
  r.amount = Math.round(input.amount);
  r.category_id = input.type === 'transfer' ? null : (input.categoryId ?? null);
  r.account_id = input.accountId;
  r.to_account_id = input.type === 'transfer' ? (input.toAccountId ?? null) : null;
  r.frequency = input.frequency;
  r.interval_count = Math.max(1, input.intervalCount ?? 1);
  r.day_of_month =
    input.frequency === 'monthly'
      ? (input.dayOfMonth ?? Number(input.startDate.slice(8, 10))) || 1
      : null;
  r.start_date = input.startDate;
  r.next_due_date = input.startDate;
  r.end_date = input.endDate ?? null;
  r.active = input.active === false ? 0 : 1;
  saveWebStore(store);
}

export async function setRecurringActive(id: number, active: boolean): Promise<void> {
  const store = getWebStore();
  const r = store.recurring_rules.find((x) => x.id === id);
  if (!r) return;
  r.active = active ? 1 : 0;
  saveWebStore(store);
}

export async function deleteRecurringRule(id: number): Promise<void> {
  const store = getWebStore();
  store.recurring_rules = store.recurring_rules.filter((r) => r.id !== id);
  saveWebStore(store);
}
