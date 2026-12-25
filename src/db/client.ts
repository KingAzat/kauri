import * as SQLite from 'expo-sqlite';

import { DEFAULT_CURRENCY, type CurrencyCode } from '@/constants';
import { SCHEMA_SQL } from './schema';
import { seedDatabaseIfEmpty } from './seed';

const DB_NAME = 'kauri.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = initDatabase();
  }
  return dbPromise;
}

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(transactions)');
  if (!cols.some((c) => c.name === 'receipt_uri')) {
    await db.execAsync('ALTER TABLE transactions ADD COLUMN receipt_uri TEXT;');
  }
}

async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(SCHEMA_SQL);
  await runMigrations(db);
  await seedDatabaseIfEmpty(db, DEFAULT_CURRENCY);
  return db;
}

export async function resetAllData(currency: CurrencyCode = DEFAULT_CURRENCY): Promise<void> {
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
  });
  await seedDatabaseIfEmpty(db, currency);
}

export async function loadDemoDataNow(): Promise<void> {
  const { loadDemoData } = await import('./seed');
  const db = await getDatabase();
  await loadDemoData(db);
}
