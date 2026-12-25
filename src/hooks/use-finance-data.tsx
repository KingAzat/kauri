import React, { createContext, use, useCallback, useEffect, useState } from 'react';

import { getDatabase } from '@/db/client';
import { listAccounts, type AccountRow } from '@/db/repositories/accounts-repo';
import { listBudgetsForMonth } from '@/db/repositories/budgets-repo';
import { listCategories, type CategoryRow } from '@/db/repositories/categories-repo';
import { readSettings } from '@/hooks/use-settings';
import {
  notifyBudgetThresholdsIfCrossed,
  notifyRecurringPosted,
} from '@/services/notifications';
import { runDueRecurringRules } from '@/services/recurring-runner';
import { currentMonthKey } from '@/utils/date';

interface FinanceContextValue {
  ready: boolean;
  initError: string | null;
  revision: number;
  accounts: AccountRow[];
  allAccounts: AccountRow[];
  categories: CategoryRow[];
  refresh: (options?: { checkBudgetAlerts?: boolean }) => Promise<void>;
  autoPostedCount: number;
  dismissAutoPosted: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [allAccounts, setAllAccounts] = useState<AccountRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [autoPostedCount, setAutoPostedCount] = useState(0);

  const refresh = useCallback(async (options?: { checkBudgetAlerts?: boolean }) => {
    const [accs, cats] = await Promise.all([listAccounts(true), listCategories()]);
    setAllAccounts(accs);
    setCategories(cats);
    setRevision((r) => r + 1);

    if (options?.checkBudgetAlerts) {
      const s = readSettings();
      if (s.budgetAlertsEnabled) {
        try {
          const budgets = await listBudgetsForMonth(currentMonthKey());
          await notifyBudgetThresholdsIfCrossed(budgets, s.currency, true);
        } catch {
          // non-blocking
        }
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await getDatabase();
        const posted = await runDueRecurringRules();
        const [accs, cats] = await Promise.all([listAccounts(true), listCategories()]);
        if (!active) return;
        setAllAccounts(accs);
        setCategories(cats);
        if (posted > 0) {
          setAutoPostedCount(posted);
          notifyRecurringPosted(posted).catch(() => {});
        }
        setReady(true);
      } catch (err) {
        if (!active) return;
        setInitError(err instanceof Error ? err.message : 'Erreur d’initialisation SQLite');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const accounts = allAccounts.filter((a) => a.archived === 0);

  return (
    <FinanceContext.Provider
      value={{
        ready,
        initError,
        revision,
        accounts,
        allAccounts,
        categories,
        refresh,
        autoPostedCount,
        dismissAutoPosted: () => setAutoPostedCount(0),
      }}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinanceData() {
  const ctx = use(FinanceContext);
  if (!ctx) {
    throw new Error('useFinanceData doit être utilisé dans <FinanceProvider>.');
  }
  return ctx;
}
