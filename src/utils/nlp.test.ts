import { describe, it, expect } from 'vitest';
import { parseTaskInput } from './nlp';
import { addDaysISO, todayISO } from './date';

describe('parseTaskInput', () => {
  it('extracts priority, tags, date, and time tokens cleanly', () => {
    const res = parseTaskInput('Review architecture doc tomorrow at 3:30pm !high #deep-work #eng');
    expect(res.cleanTitle).toBe('Review architecture doc');
    expect(res.dueDate).toBe(addDaysISO(todayISO(), 1));
    expect(res.dueTime).toBe('15:30');
    expect(res.priority).toBe(5);
    expect(res.tags).toEqual(['deep-work', 'eng']);
  });

  it('parses numeric priorities and 24-hour times', () => {
    const res = parseTaskInput('Standup today 09:15 !2');
    expect(res.cleanTitle).toBe('Standup');
    expect(res.dueDate).toBe(todayISO());
    expect(res.dueTime).toBe('09:15');
    expect(res.priority).toBe(3);
  });

  it('parses repeat expressions and assigns default today date', () => {
    const res = parseTaskInput('Morning mobility every weekday !low');
    expect(res.cleanTitle).toBe('Morning mobility');
    expect(res.repeat).toBe('weekdays');
    expect(res.dueDate).toBe(todayISO());
    expect(res.priority).toBe(1);
  });

  it('respects disabled NLP flag', () => {
    const res = parseTaskInput('Meet Alex tomorrow !high #team', false);
    expect(res.cleanTitle).toBe('Meet Alex tomorrow !high #team');
    expect(res.dueDate).toBeUndefined();
    expect(res.priority).toBeUndefined();
    expect(res.tags).toEqual([]);
  });
});
