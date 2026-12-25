import { getWebStore, saveWebStore, type WebStoreData } from './web-store';
import { SCHEMA_VERSION } from './schema';

function downloadText(filename: string, text: string, mimeType: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsv(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[;"\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function exportTransactionsCsv(): Promise<string> {
  const store = getWebStore();
  const header = ['Date', 'Type', 'Montant', 'Description', 'Catégorie', 'Compte', 'Vers compte', 'Source', 'Note', 'Transcription vocale'].join(';');
  const lines = store.transactions.map((t) => {
    const cat = store.categories.find((c) => c.id === t.category_id)?.name ?? '';
    const acc = store.accounts.find((a) => a.id === t.account_id)?.name ?? '';
    const toAcc = t.to_account_id ? (store.accounts.find((a) => a.id === t.to_account_id)?.name ?? '') : '';
    return [t.occurred_at, t.type, t.amount, t.description, cat, acc, toAcc, t.source, t.note, t.raw_transcript]
      .map(escapeCsv)
      .join(';');
  });
  const csv = `\uFEFF${header}\n${lines.join('\n')}`;
  downloadText(`kauri-export-${Date.now()}.csv`, csv, 'text/csv;charset=utf-8');
  return 'downloaded';
}

export async function exportBackupJson(): Promise<string> {
  const store = getWebStore();
  const payload = {
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    accounts: store.accounts,
    categories: store.categories,
    recurring_rules: store.recurring_rules,
    transactions: store.transactions,
    budgets: store.budgets,
    savings_goals: store.savings_goals,
  };
  downloadText(`kauri-sauvegarde-${Date.now()}.json`, JSON.stringify(payload, null, 2), 'application/json');
  return 'downloaded';
}

export async function restoreBackupFromJson(jsonText: string): Promise<{ transactions: number }> {
  const parsed = JSON.parse(jsonText) as Partial<WebStoreData>;
  if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
    throw new Error('Fichier de sauvegarde JSON invalide.');
  }
  const allIds = [
    ...(parsed.accounts ?? []).map((x) => Number(x.id) || 0),
    ...(parsed.categories ?? []).map((x) => Number(x.id) || 0),
    ...(parsed.transactions ?? []).map((x) => Number(x.id) || 0),
    ...(parsed.budgets ?? []).map((x) => Number(x.id) || 0),
    ...(parsed.recurring_rules ?? []).map((x) => Number(x.id) || 0),
    ...(parsed.savings_goals ?? []).map((x) => Number(x.id) || 0),
  ];
  const nextId = Math.max(1, ...allIds) + 1;
  saveWebStore({
    nextId,
    accounts: parsed.accounts,
    categories: parsed.categories ?? [],
    transactions: parsed.transactions,
    budgets: parsed.budgets ?? [],
    recurring_rules: parsed.recurring_rules ?? [],
    savings_goals: parsed.savings_goals ?? [],
  });
  return { transactions: parsed.transactions.length };
}

export async function pickAndRestoreBackupJson(): Promise<{ transactions: number } | null> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const text = await file.text();
        resolve(await restoreBackupFromJson(text));
      } catch (err) {
        reject(err);
      }
    };
    input.click();
  });
}
