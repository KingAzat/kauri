import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { z } from 'zod';

import { getDatabase } from './client';
import { SCHEMA_VERSION } from './schema';

const backupSchema = z.object({
  version: z.number(),
  exportedAt: z.string(),
  accounts: z.array(z.record(z.string(), z.unknown())),
  categories: z.array(z.record(z.string(), z.unknown())),
  recurring_rules: z.array(z.record(z.string(), z.unknown())),
  transactions: z.array(z.record(z.string(), z.unknown())),
  budgets: z.array(z.record(z.string(), z.unknown())),
  savings_goals: z.array(z.record(z.string(), z.unknown())).optional(),
});

function escapeCsv(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[;"\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function exportTransactionsCsv(): Promise<string> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    occurred_at: string;
    type: string;
    amount: number;
    description: string;
    category_name: string | null;
    account_name: string;
    to_account_name: string | null;
    source: string;
    note: string;
    raw_transcript: string | null;
  }>(
    `SELECT
      t.occurred_at, t.type, t.amount, t.description,
      c.name AS category_name, a.name AS account_name, ta.name AS to_account_name,
      t.source, t.note, t.raw_transcript
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     INNER JOIN accounts a ON a.id = t.account_id
     LEFT JOIN accounts ta ON ta.id = t.to_account_id
     ORDER BY t.occurred_at DESC`
  );

  const header = [
    'Date',
    'Type',
    'Montant',
    'Description',
    'Catégorie',
    'Compte',
    'Vers compte',
    'Source',
    'Note',
    'Transcription vocale',
  ].join(';');

  const lines = rows.map((r) =>
    [
      r.occurred_at,
      r.type,
      r.amount,
      r.description,
      r.category_name,
      r.account_name,
      r.to_account_name,
      r.source,
      r.note,
      r.raw_transcript,
    ]
      .map(escapeCsv)
      .join(';')
  );

  const csv = `\uFEFF${header}\n${lines.join('\n')}`;
  const file = new File(Paths.cache, `kauri-export-${Date.now()}.csv`);
  file.create({ overwrite: true });
  file.write(csv);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Exporter les transactions (CSV)',
    });
  }
  return file.uri;
}

export async function exportBackupJson(): Promise<string> {
  const db = await getDatabase();
  const payload = {
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    accounts: await db.getAllAsync('SELECT * FROM accounts'),
    categories: await db.getAllAsync('SELECT * FROM categories'),
    recurring_rules: await db.getAllAsync('SELECT * FROM recurring_rules'),
    transactions: await db.getAllAsync('SELECT * FROM transactions'),
    budgets: await db.getAllAsync('SELECT * FROM budgets'),
    savings_goals: await db.getAllAsync('SELECT * FROM savings_goals'),
  };

  const json = JSON.stringify(payload, null, 2);
  const file = new File(Paths.cache, `kauri-sauvegarde-${Date.now()}.json`);
  file.create({ overwrite: true });
  file.write(json);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Sauvegarde Kauri (JSON)',
    });
  }
  return file.uri;
}

export async function restoreBackupFromJson(jsonText: string): Promise<{ transactions: number }> {
  const parsed = backupSchema.parse(JSON.parse(jsonText));
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM transactions;
      DELETE FROM budgets;
      DELETE FROM savings_goals;
      DELETE FROM recurring_rules;
      DELETE FROM accounts;
      DELETE FROM categories;
    `);

    for (const c of parsed.categories as Record<string, string | number | null>[]) {
      await db.runAsync(
        'INSERT INTO categories (id, name, kind, icon, color, keywords, is_default) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [c.id, c.name, c.kind, c.icon, c.color, c.keywords ?? '', c.is_default ?? 0]
      );
    }
    for (const a of parsed.accounts as Record<string, string | number | null>[]) {
      await db.runAsync(
        'INSERT INTO accounts (id, name, type, initial_balance, currency, color, icon, archived, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          a.id,
          a.name,
          a.type,
          a.initial_balance ?? 0,
          a.currency ?? 'XOF',
          a.color,
          a.icon,
          a.archived ?? 0,
          a.created_at,
        ]
      );
    }
    for (const r of parsed.recurring_rules as Record<string, string | number | null>[]) {
      await db.runAsync(
        `INSERT INTO recurring_rules
         (id, title, type, amount, category_id, account_id, to_account_id, frequency, interval_count, day_of_month, start_date, next_due_date, end_date, active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          r.id,
          r.title,
          r.type,
          r.amount,
          r.category_id ?? null,
          r.account_id,
          r.to_account_id ?? null,
          r.frequency,
          r.interval_count ?? 1,
          r.day_of_month ?? null,
          r.start_date,
          r.next_due_date,
          r.end_date ?? null,
          r.active ?? 1,
          r.created_at,
        ]
      );
    }
    for (const t of parsed.transactions as Record<string, string | number | null>[]) {
      await db.runAsync(
        `INSERT INTO transactions
         (id, type, amount, description, note, category_id, account_id, to_account_id, occurred_at, source, raw_transcript, receipt_uri, recurring_rule_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.id,
          t.type,
          t.amount,
          t.description,
          t.note ?? '',
          t.category_id ?? null,
          t.account_id,
          t.to_account_id ?? null,
          t.occurred_at,
          t.source ?? 'manual',
          t.raw_transcript ?? null,
          t.receipt_uri ?? null,
          t.recurring_rule_id ?? null,
          t.created_at,
          t.updated_at,
        ]
      );
    }
    for (const b of parsed.budgets as Record<string, string | number | null>[]) {
      await db.runAsync(
        'INSERT INTO budgets (id, category_id, month, amount_limit, alert_threshold) VALUES (?, ?, ?, ?, ?)',
        [b.id, b.category_id, b.month, b.amount_limit, b.alert_threshold ?? 0.8]
      );
    }
    for (const g of (parsed.savings_goals ?? []) as Record<string, string | number | null>[]) {
      await db.runAsync(
        'INSERT INTO savings_goals (id, title, target_amount, current_amount, target_date, color, icon, account_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          g.id,
          g.title,
          g.target_amount,
          g.current_amount ?? 0,
          g.target_date ?? null,
          g.color ?? '#0F766E',
          g.icon ?? 'shield.fill',
          g.account_id ?? null,
          g.created_at,
        ]
      );
    }
  });

  return { transactions: parsed.transactions.length };
}

export async function pickAndRestoreBackupJson(): Promise<{ transactions: number } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.[0]?.uri) return null;
  const file = new File(result.assets[0].uri);
  const text = await file.text();
  return restoreBackupFromJson(text);
}
