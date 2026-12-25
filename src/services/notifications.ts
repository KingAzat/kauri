import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { CurrencyCode } from '@/constants';
import type { BudgetStatusRow } from '@/db/repositories/budgets-repo';
import { formatMoney } from '@/utils/currency';

const DAILY_REMINDER_ID = 'kauri_daily_reminder';
const ALERTED_KEY_PREFIX = 'kauri_budget_alerted_';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('kauri-alerts', {
        name: 'Rappels & alertes budget',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 100, 200],
        lightColor: '#0F766E',
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function scheduleDailyExpenseReminder(
  enabled: boolean,
  hour: number,
  minute: number
): Promise<boolean> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.identifier === DAILY_REMINDER_ID || item.content.data?.kind === 'daily_reminder') {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }

    if (!enabled) return true;

    const granted = await ensureNotificationPermissions();
    if (!granted) return false;

    await Notifications.scheduleNotificationAsync({
      identifier: DAILY_REMINDER_ID,
      content: {
        title: 'Vos dépenses du jour ?',
        body: 'Dites-le à Kauri en 3 secondes pour garder votre budget à jour.',
        sound: true,
        data: { kind: 'daily_reminder', route: '/voice' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: Math.max(0, Math.min(23, hour)),
        minute: Math.max(0, Math.min(59, minute)),
        channelId: Platform.OS === 'android' ? 'kauri-alerts' : undefined,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendTestNotification(): Promise<{ ok: boolean; message: string }> {
  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return {
      ok: false,
      message: 'Autorisation de notification refusée sur cet appareil.',
    };
  }
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Kauri · Notifications actives',
        body: 'Vous recevrez vos rappels quotidiens et vos alertes de budget ici.',
        sound: true,
        data: { kind: 'test' },
      },
      trigger: null,
    });
    return { ok: true, message: 'Notification de test envoyée.' };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : 'Erreur d’envoi de notification.',
    };
  }
}

export async function notifyBudgetThresholdsIfCrossed(
  budgets: BudgetStatusRow[],
  currency: CurrencyCode,
  enabled: boolean
): Promise<void> {
  if (!enabled) return;
  const granted = await ensureNotificationPermissions();
  if (!granted) return;

  for (const b of budgets) {
    if (b.status === 'ok') continue;
    const key = `${ALERTED_KEY_PREFIX}${b.month}_${b.category_id}_${b.status}`;
    try {
      if (globalThis.localStorage?.getItem(key) === '1') continue;
      globalThis.localStorage?.setItem(key, '1');
    } catch {
      // continue without dedupe if storage unavailable
    }

    const isOver = b.status === 'exceeded';
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: isOver
            ? `Budget dépassé · ${b.category_name}`
            : `Budget bientôt atteint · ${b.category_name}`,
          body: `${formatMoney(b.spent, currency)} dépensés sur ${formatMoney(b.amount_limit, currency)} (${Math.round(b.ratio * 100)} %).`,
          sound: true,
          data: { kind: 'budget_alert', categoryId: b.category_id },
        },
        trigger: null,
      });
    } catch {
      // ignore delivery error
    }
  }
}

export async function notifyRecurringPosted(count: number): Promise<void> {
  if (count <= 0) return;
  const granted = await ensureNotificationPermissions();
  if (!granted) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${count} opération${count > 1 ? 's' : ''} récurrente${count > 1 ? 's' : ''}`,
        body: 'Vos échéances automatiques ont été enregistrées.',
        data: { kind: 'recurring_posted' },
      },
      trigger: null,
    });
  } catch {
    // ignore
  }
}
