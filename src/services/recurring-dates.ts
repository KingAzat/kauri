import type { RecurringFrequency } from '@/constants';
import { daysInMonth, parseDateKey, toDateKey } from '@/utils/date';

export function advanceDueDate(
  dateKey: string,
  frequency: RecurringFrequency,
  intervalCount: number,
  preferredDayOfMonth?: number | null
): string {
  const step = Math.max(1, Math.floor(intervalCount));
  const d = parseDateKey(dateKey);

  if (frequency === 'daily') {
    d.setDate(d.getDate() + step);
    return toDateKey(d);
  }
  if (frequency === 'weekly') {
    d.setDate(d.getDate() + step * 7);
    return toDateKey(d);
  }
  if (frequency === 'monthly') {
    const targetDay = preferredDayOfMonth && preferredDayOfMonth >= 1 ? preferredDayOfMonth : d.getDate();
    const totalMonths = d.getFullYear() * 12 + d.getMonth() + step;
    const nextYear = Math.floor(totalMonths / 12);
    const nextMonth0 = totalMonths % 12;
    const clampedDay = Math.min(targetDay, daysInMonth(nextYear, nextMonth0));
    return toDateKey(new Date(nextYear, nextMonth0, clampedDay, 12, 0, 0));
  }
  const targetYear = d.getFullYear() + step;
  const clampedDay = Math.min(d.getDate(), daysInMonth(targetYear, d.getMonth()));
  return toDateKey(new Date(targetYear, d.getMonth(), clampedDay, 12, 0, 0));
}

export function computeDueOccurrences(params: {
  nextDueDate: string;
  todayKey: string;
  endDate?: string | null;
  frequency: RecurringFrequency;
  intervalCount: number;
  dayOfMonth?: number | null;
  maxOccurrences?: number;
}): { dueDates: string[]; newNextDueDate: string } {
  const max = params.maxOccurrences ?? 60;
  const dueDates: string[] = [];
  let cursor = params.nextDueDate;

  while (cursor <= params.todayKey && dueDates.length < max) {
    if (params.endDate && cursor > params.endDate) break;
    dueDates.push(cursor);
    cursor = advanceDueDate(cursor, params.frequency, params.intervalCount, params.dayOfMonth);
  }

  return { dueDates, newNextDueDate: cursor };
}
