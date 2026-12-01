export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function addDays(key: string, amount: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

export function dateKeyFromIso(iso: string): string {
  return toDateKey(new Date(iso));
}

const longFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const weekdayFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });
const dayMonthFormat = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' });

export function formatLongDate(key: string): string {
  return longFormat.format(parseDateKey(key));
}

export function formatWeekdayShort(key: string): string {
  return weekdayFormat.format(parseDateKey(key)).replace('.', '');
}

export function formatDayMonth(key: string): string {
  return dayMonthFormat.format(parseDateKey(key));
}
