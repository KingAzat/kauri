import { DEFAULT_BUDGET_ALERT_THRESHOLD } from '@/constants';
import { getMonthBounds, shiftMonthKey } from '@/utils/date';
import { getWebStore, saveWebStore } from '../web-store';
import type { BudgetStatusRow } from './budgets-repo';

export async function listBudgetsForMonth(monthKey: string): Promise<BudgetStatusRow[]> {
  const store = getWebStore();
  const { start, end } = getMonthBounds(monthKey);
  return store.budgets
    .filter((b) => b.month === monthKey)
    .map((b) => {
      const cat = store.categories.find((c) => c.id === b.category_id);
      const spent = store.transactions
        .filter(
          (t) =>
            t.type === 'expense' &&
            t.category_id === b.category_id &&
            t.occurred_at >= start &&
            t.occurred_at <= end
        )
        .reduce((s, t) => s + t.amount, 0);
      const ratio = b.amount_limit > 0 ? spent / b.amount_limit : 0;
      const status: BudgetStatusRow['status'] =
        ratio >= 1 ? 'exceeded' : ratio >= b.alert_threshold ? 'warning' : 'ok';
      return {
        id: b.id,
        category_id: b.category_id,
        category_name: cat?.name ?? 'Catégorie',
        category_icon: cat?.icon ?? 'tag.fill',
        category_color: cat?.color ?? '#64748B',
        month: b.month,
        amount_limit: b.amount_limit,
        alert_threshold: b.alert_threshold,
        spent,
        ratio,
        status,
      };
    })
    .sort((a, b) => b.ratio - a.ratio || a.category_name.localeCompare(b.category_name));
}

export async function upsertBudget(input: {
  categoryId: number;
  month: string;
  amountLimit: number;
  alertThreshold?: number;
}): Promise<void> {
  const store = getWebStore();
  const existing = store.budgets.find(
    (b) => b.category_id === input.categoryId && b.month === input.month
  );
  if (existing) {
    existing.amount_limit = Math.round(input.amountLimit);
    existing.alert_threshold = input.alertThreshold ?? DEFAULT_BUDGET_ALERT_THRESHOLD;
  } else {
    store.budgets.push({
      id: store.nextId++,
      category_id: input.categoryId,
      month: input.month,
      amount_limit: Math.round(input.amountLimit),
      alert_threshold: input.alertThreshold ?? DEFAULT_BUDGET_ALERT_THRESHOLD,
    });
  }
  saveWebStore(store);
}

export async function deleteBudget(id: number): Promise<void> {
  const store = getWebStore();
  store.budgets = store.budgets.filter((b) => b.id !== id);
  saveWebStore(store);
}

export async function copyBudgetsFromPreviousMonth(targetMonth: string): Promise<number> {
  const store = getWebStore();
  const prevMonth = shiftMonthKey(targetMonth, -1);
  const prev = store.budgets.filter((b) => b.month === prevMonth);
  let copied = 0;
  for (const b of prev) {
    if (!store.budgets.some((x) => x.category_id === b.category_id && x.month === targetMonth)) {
      store.budgets.push({
        id: store.nextId++,
        category_id: b.category_id,
        month: targetMonth,
        amount_limit: b.amount_limit,
        alert_threshold: b.alert_threshold,
      });
      copied++;
    }
  }
  saveWebStore(store);
  return copied;
}
