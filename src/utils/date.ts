const MONTHS_FR = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

const MONTHS_SHORT_FR = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function toIsoLocal(date: Date = new Date()): string {
  return `${toDateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function nowIsoLocal(): string {
  return toIsoLocal(new Date());
}

export function todayDateKey(): string {
  return toDateKey(new Date());
}

export function currentMonthKey(): string {
  return toMonthKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1, 12, 0, 0);
  return toMonthKey(d);
}

export function getMonthBounds(monthKey: string): { start: string; end: string } {
  const [y, m] = monthKey.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return {
    start: `${y}-${pad(m)}-01T00:00:00`,
    end: `${y}-${pad(m)}-${pad(lastDay)}T23:59:59`,
  };
}

export function getRecentMonthKeys(endMonthKey: string, count: number): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    keys.push(shiftMonthKey(endMonthKey, -i));
  }
  return keys;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const name = MONTHS_FR[(m || 1) - 1] ?? '';
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${y}`;
}

export function formatMonthShort(monthKey: string): string {
  const [, m] = monthKey.split('-').map(Number);
  return MONTHS_SHORT_FR[(m || 1) - 1] ?? '';
}

export function formatDayHeading(dateKey: string, reference: Date = new Date()): string {
  const today = toDateKey(reference);
  const yestDate = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate() - 1);
  const yesterday = toDateKey(yestDate);

  if (dateKey === today) return "Aujourd'hui";
  if (dateKey === yesterday) return 'Hier';

  const d = parseDateKey(dateKey);
  const sameYear = d.getFullYear() === reference.getFullYear();
  return sameYear
    ? `${d.getDate()} ${MONTHS_FR[d.getMonth()]}`
    : `${d.getDate()} ${MONTHS_SHORT_FR[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDate(isoOrKey: string): string {
  const d = parseDateKey(isoOrKey);
  return `${d.getDate()} ${MONTHS_SHORT_FR[d.getMonth()]}`;
}

export function formatTimeShort(iso: string): string {
  if (!iso.includes('T')) return '';
  return iso.slice(11, 16);
}

export function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}
