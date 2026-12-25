import { getWebStore, saveWebStore } from '@/db/web-store';
import { nowIsoLocal, todayDateKey } from '@/utils/date';
import { computeDueOccurrences } from './recurring-dates';

export async function runDueRecurringRules(todayKey: string = todayDateKey()): Promise<number> {
  const store = getWebStore();
  let inserted = 0;
  const now = nowIsoLocal();

  for (const rule of store.recurring_rules) {
    if (rule.active !== 1 || rule.next_due_date > todayKey) continue;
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
      const exists = store.transactions.some(
        (t) => t.recurring_rule_id === rule.id && t.occurred_at === occurredAt
      );
      if (!exists) {
        store.transactions.push({
          id: store.nextId++,
          type: rule.type,
          amount: rule.amount,
          description: rule.title,
          note: 'Généré automatiquement',
          category_id: rule.category_id,
          account_id: rule.account_id,
          to_account_id: rule.to_account_id,
          occurred_at: occurredAt,
          source: 'recurring',
          raw_transcript: null,
          receipt_uri: null,
          recurring_rule_id: rule.id,
          created_at: now,
          updated_at: now,
        });
        inserted++;
      }
    }

    rule.next_due_date = newNextDueDate;
    rule.active = !rule.end_date || newNextDueDate <= rule.end_date ? 1 : 0;
  }

  if (inserted > 0) saveWebStore(store);
  return inserted;
}
