import { getDatabase } from '@/db/client';
import type { RecurringRuleRow } from '@/db/repositories/recurring-repo';
import { nowIsoLocal, todayDateKey } from '@/utils/date';
import { computeDueOccurrences } from './recurring-dates';

export async function runDueRecurringRules(todayKey: string = todayDateKey()): Promise<number> {
  const db = await getDatabase();
  const rules = await db.getAllAsync<RecurringRuleRow>(
    `SELECT r.*, NULL as category_name, NULL as category_icon, NULL as category_color, '' as account_name
     FROM recurring_rules r
     WHERE r.active = 1 AND r.next_due_date <= ?`,
    [todayKey]
  );

  if (rules.length === 0) return 0;

  let inserted = 0;
  const now = nowIsoLocal();

  await db.withTransactionAsync(async () => {
    for (const rule of rules) {
      const { dueDates, newNextDueDate } = computeDueOccurrences({
        nextDueDate: rule.next_due_date,
        todayKey,
        endDate: rule.end_date,
        frequency: rule.frequency,
        intervalCount: rule.interval_count,
        dayOfMonth: rule.day_of_month,
      });

      for (const dateKey of dueDates) {
        const occurredAt = `${dateKey}T09:00:00`;
        const existing = await db.getFirstAsync<{ c: number }>(
          'SELECT COUNT(*) as c FROM transactions WHERE recurring_rule_id = ? AND occurred_at = ?',
          [rule.id, occurredAt]
        );
        if ((existing?.c ?? 0) === 0) {
          await db.runAsync(
            `INSERT INTO transactions
             (type, amount, description, note, category_id, account_id, to_account_id, occurred_at, source, recurring_rule_id, created_at, updated_at)
             VALUES (?, ?, ?, 'Généré automatiquement', ?, ?, ?, ?, 'recurring', ?, ?, ?)`,
            [
              rule.type,
              rule.amount,
              rule.title,
              rule.category_id,
              rule.account_id,
              rule.to_account_id,
              occurredAt,
              rule.id,
              now,
              now,
            ]
          );
          inserted++;
        }
      }

      const stillActive = !rule.end_date || newNextDueDate <= rule.end_date ? 1 : 0;
      await db.runAsync(
        'UPDATE recurring_rules SET next_due_date = ?, active = ? WHERE id = ?',
        [newNextDueDate, stillActive, rule.id]
      );
    }
  });

  return inserted;
}
