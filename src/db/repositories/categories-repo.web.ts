import { getWebStore, saveWebStore } from '../web-store';
import type { CategoryRow } from './categories-repo';

export async function listCategories(kind?: 'expense' | 'income'): Promise<CategoryRow[]> {
  const store = getWebStore();
  return store.categories
    .filter((c) => !kind || c.kind === kind)
    .sort((a, b) => a.kind.localeCompare(b.kind) || b.is_default - a.is_default || a.name.localeCompare(b.name));
}

export async function createCategory(input: {
  name: string;
  kind: 'expense' | 'income';
  icon: string;
  color: string;
  keywords?: string;
}): Promise<number> {
  const store = getWebStore();
  const id = store.nextId++;
  store.categories.push({
    id,
    name: input.name.trim(),
    kind: input.kind,
    icon: input.icon,
    color: input.color,
    keywords: (input.keywords ?? '').trim(),
    is_default: 0,
  });
  saveWebStore(store);
  return id;
}

export async function updateCategory(
  id: number,
  input: { name: string; icon: string; color: string; keywords?: string }
): Promise<void> {
  const store = getWebStore();
  const c = store.categories.find((x) => x.id === id);
  if (!c) return;
  c.name = input.name.trim();
  c.icon = input.icon;
  c.color = input.color;
  c.keywords = (input.keywords ?? '').trim();
  saveWebStore(store);
}

export async function deleteCategory(id: number): Promise<void> {
  const store = getWebStore();
  store.categories = store.categories.filter((c) => c.id !== id);
  store.transactions.forEach((t) => {
    if (t.category_id === id) t.category_id = null;
  });
  store.budgets = store.budgets.filter((b) => b.category_id !== id);
  saveWebStore(store);
}
