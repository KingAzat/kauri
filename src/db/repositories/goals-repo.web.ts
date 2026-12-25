import { nowIsoLocal } from '@/utils/date';
import { getWebStore, saveWebStore } from '../web-store';
import type { SavingsGoalRow } from './goals-repo';

export async function listSavingsGoals(): Promise<SavingsGoalRow[]> {
  const store = getWebStore();
  return store.savings_goals
    .map((g) => ({
      ...g,
      account_name: g.account_id
        ? (store.accounts.find((a) => a.id === g.account_id)?.name ?? null)
        : null,
      ratio: g.target_amount > 0 ? Math.min(1, g.current_amount / g.target_amount) : 0,
    }))
    .sort((a, b) => b.ratio - a.ratio || a.id - b.id);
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
  const store = getWebStore();
  const id = store.nextId++;
  store.savings_goals.push({
    id,
    title: input.title.trim(),
    target_amount: Math.round(input.targetAmount),
    current_amount: Math.max(0, Math.round(input.currentAmount ?? 0)),
    target_date: input.targetDate ?? null,
    color: input.color,
    icon: input.icon,
    account_id: input.accountId ?? null,
    created_at: nowIsoLocal(),
  });
  saveWebStore(store);
  return id;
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
  const store = getWebStore();
  const g = store.savings_goals.find((x) => x.id === id);
  if (!g) return;
  g.title = input.title.trim();
  g.target_amount = Math.round(input.targetAmount);
  g.current_amount = Math.max(0, Math.round(input.currentAmount));
  g.target_date = input.targetDate ?? null;
  g.color = input.color;
  g.icon = input.icon;
  g.account_id = input.accountId ?? null;
  saveWebStore(store);
}

export async function contributeToGoal(id: number, deltaMinor: number): Promise<void> {
  const store = getWebStore();
  const g = store.savings_goals.find((x) => x.id === id);
  if (!g) return;
  g.current_amount = Math.max(0, g.current_amount + Math.round(deltaMinor));
  saveWebStore(store);
}

export async function deleteSavingsGoal(id: number): Promise<void> {
  const store = getWebStore();
  store.savings_goals = store.savings_goals.filter((g) => g.id !== id);
  saveWebStore(store);
}
