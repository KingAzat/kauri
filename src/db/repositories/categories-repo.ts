import { getDatabase } from '../client';

export interface CategoryRow {
  id: number;
  name: string;
  kind: 'expense' | 'income';
  icon: string;
  color: string;
  keywords: string;
  is_default: number;
}

export async function listCategories(kind?: 'expense' | 'income'): Promise<CategoryRow[]> {
  const db = await getDatabase();
  if (kind) {
    return db.getAllAsync<CategoryRow>(
      'SELECT * FROM categories WHERE kind = ? ORDER BY is_default DESC, name ASC',
      [kind]
    );
  }
  return db.getAllAsync<CategoryRow>(
    'SELECT * FROM categories ORDER BY kind ASC, is_default DESC, name ASC'
  );
}

export async function createCategory(input: {
  name: string;
  kind: 'expense' | 'income';
  icon: string;
  color: string;
  keywords?: string;
}): Promise<number> {
  const db = await getDatabase();
  const res = await db.runAsync(
    'INSERT INTO categories (name, kind, icon, color, keywords, is_default) VALUES (?, ?, ?, ?, ?, 0)',
    [input.name.trim(), input.kind, input.icon, input.color, (input.keywords ?? '').trim()]
  );
  return Number(res.lastInsertRowId);
}

export async function updateCategory(
  id: number,
  input: { name: string; icon: string; color: string; keywords?: string }
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE categories SET name = ?, icon = ?, color = ?, keywords = ? WHERE id = ?',
    [input.name.trim(), input.icon, input.color, (input.keywords ?? '').trim(), id]
  );
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
}
