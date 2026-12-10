import { describe, it, expect } from 'vitest';
import {
  addDaysISO,
  daysDifference,
  formatFocusMinutes,
  formatTimerClock,
  getMonthGrid,
  getWeekDates,
  isWithinNext7Days,
  todayISO,
} from './date';

describe('date utilities', () => {
  it('builds a 42-cell month grid respecting weekStartsOn', () => {
    const sundayGrid = getMonthGrid(2026, 11, 0); // Dec 2026
    const mondayGrid = getMonthGrid(2026, 11, 1);
    expect(sundayGrid).toHaveLength(42);
    expect(mondayGrid).toHaveLength(42);
    expect(sundayGrid[0].getDay()).toBe(0);
    expect(mondayGrid[0].getDay()).toBe(1);
  });

  it('returns 7 days for getWeekDates', () => {
    const week = getWeekDates(new Date(2026, 11, 10), 1);
    expect(week).toHaveLength(7);
    expect(week[0].getDay()).toBe(1);
  });

  it('formats timer clock and focus minutes accurately', () => {
    expect(formatTimerClock(1500)).toBe('25:00');
    expect(formatTimerClock(65)).toBe('01:05');
    expect(formatFocusMinutes(1500)).toBe('25m');
    expect(formatFocusMinutes(5400)).toBe('1h 30m');
  });

  it('computes daysDifference and 7-day window properly', () => {
    const today = todayISO();
    const in3 = addDaysISO(today, 3);
    const in10 = addDaysISO(today, 10);
    expect(daysDifference(in3, today)).toBe(3);
    expect(isWithinNext7Days(in3)).toBe(true);
    expect(isWithinNext7Days(in10)).toBe(false);
  });
});
