import type { CurrencyCode } from '@/constants';
import type { BudgetStatusRow } from '@/db/repositories/budgets-repo';
import { formatMoney } from '@/utils/currency';

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  const perm = await Notification.requestPermission();
  return perm === 'granted';
}

export async function scheduleDailyExpenseReminder(
  enabled: boolean,
  _hour: number,
  _minute: number
): Promise<boolean> {
  if (!enabled) return true;
  return ensureNotificationPermissions();
}

export async function sendTestNotification(): Promise<{ ok: boolean; message: string }> {
  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return {
      ok: false,
      message: 'Activez les notifications du navigateur pour recevoir le test.',
    };
  }
  new Notification('Kauri · Notifications actives', {
    body: 'Les alertes budget et rappels sont prêts sur cet appareil.',
  });
  return { ok: true, message: 'Notification web envoyée.' };
}

export async function notifyBudgetThresholdsIfCrossed(
  budgets: BudgetStatusRow[],
  currency: CurrencyCode,
  enabled: boolean
): Promise<void> {
  if (!enabled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  for (const b of budgets) {
    if (b.status === 'ok') continue;
    const isOver = b.status === 'exceeded';
    new Notification(
      isOver ? `Budget dépassé · ${b.category_name}` : `Alerte budget · ${b.category_name}`,
      {
        body: `${formatMoney(b.spent, currency)} / ${formatMoney(b.amount_limit, currency)} (${Math.round(b.ratio * 100)} %).`,
      }
    );
  }
}

export async function notifyRecurringPosted(_count: number): Promise<void> {
  // no-op on web preview
}
