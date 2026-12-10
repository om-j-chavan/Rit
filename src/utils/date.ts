export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(baseISO: string, days: number): string {
  const d = parseISODate(baseISO);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function isOverdue(dueDate?: string, completed?: boolean): boolean {
  if (!dueDate || completed) return false;
  return dueDate < todayISO();
}

export function isToday(dueDate?: string): boolean {
  return dueDate === todayISO();
}

export function isTomorrow(dueDate?: string): boolean {
  return dueDate === addDaysISO(todayISO(), 1);
}

export function isWithinNext7Days(dueDate?: string): boolean {
  if (!dueDate) return false;
  const today = todayISO();
  const end = addDaysISO(today, 6);
  return dueDate >= today && dueDate <= end;
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '';
  const today = todayISO();
  if (iso === today) return 'Today';
  if (iso === addDaysISO(today, 1)) return 'Tomorrow';
  if (iso === addDaysISO(today, -1)) return 'Yesterday';
  const d = parseISODate(iso);
  const currentYear = new Date().getFullYear();
  const opts: Intl.DateTimeFormatOptions =
    d.getFullYear() === currentYear
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', day: 'numeric', year: 'numeric' };
  return d.toLocaleDateString('en-US', opts);
}

export function formatFullDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function getMonthGrid(year: number, month: number, weekStartsOn: 0 | 1): Date[] {
  const firstDay = new Date(year, month, 1);
  const startDayOfWeek = firstDay.getDay();
  const offset = (startDayOfWeek - weekStartsOn + 7) % 7;
  const gridStart = new Date(year, month, 1 - offset);
  const cells: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    cells.push(d);
  }
  return cells;
}

export function getWeekDates(anchorDate: Date, weekStartsOn: 0 | 1): Date[] {
  const day = anchorDate.getDay();
  const offset = (day - weekStartsOn + 7) % 7;
  const start = new Date(anchorDate);
  start.setDate(anchorDate.getDate() - offset);
  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
}

export function getRecent7Days(endDate: Date = new Date()): Date[] {
  const days: Date[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(endDate);
    d.setDate(endDate.getDate() - i);
    days.push(d);
  }
  return days;
}

export function daysDifference(targetISO: string, fromISO: string = todayISO()): number {
  const a = parseISODate(fromISO).getTime();
  const b = parseISODate(targetISO).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function formatTimerClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatFocusMinutes(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatTimeDisplay(time24?: string): string {
  if (!time24) return '';
  return time24;
}
