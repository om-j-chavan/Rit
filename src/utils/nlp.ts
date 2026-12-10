import { Priority, RepeatFrequency } from '../types';
import { addDaysISO, parseISODate, toISODate, todayISO } from './date';

export interface ParsedTaskTokens {
  cleanTitle: string;
  dueDate?: string;
  dueTime?: string;
  priority?: Priority;
  repeat?: RepeatFrequency;
  tags: string[];
  matchedSpans: Array<{ text: string; kind: 'date' | 'priority' | 'tag' | 'repeat' }>;
}

const WEEKDAY_MAP: Record<string, number> = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
};

function nextWeekdayISO(targetDay: number, forceNextWeek = false): string {
  const now = parseISODate(todayISO());
  const currentDay = now.getDay();
  let diff = (targetDay - currentDay + 7) % 7;
  if (diff === 0 || forceNextWeek) {
    diff = diff === 0 ? 7 : diff + 7;
  }
  return addDaysISO(todayISO(), diff);
}

/**
 * Parses TickTick-style natural language tokens from a quick-add string.
 * Supports:
 *  - Dates: today, tod, tomorrow, tom, next week, in N days, (next) monday..sun, MM/DD
 *  - Times: at 3pm, 14:30, 9:15am, 5pm
 *  - Repeat: every day / daily, every week / weekly, every month / monthly, every weekday
 *  - Priority: !high / !3, !medium / !med / !2, !low / !1, !none / !0
 *  - Tags: #work #study-1
 */
export function parseTaskInput(raw: string, enabled = true): ParsedTaskTokens {
  if (!enabled) {
    return {
      cleanTitle: raw.trim(),
      tags: [],
      matchedSpans: [],
    };
  }

  let working = raw;
  let dueDate: string | undefined;
  let dueTime: string | undefined;
  let priority: Priority | undefined;
  let repeat: RepeatFrequency | undefined;
  const tags: string[] = [];
  const matchedSpans: ParsedTaskTokens['matchedSpans'] = [];

  // 1. Tags (#tag)
  working = working.replace(/(^|\s)#([a-zA-Z0-9_-]+)/g, (_full, lead: string, tagName: string) => {
    if (!tags.includes(tagName)) tags.push(tagName);
    matchedSpans.push({ text: `#${tagName}`, kind: 'tag' });
    return lead;
  });

  // 2. Priority (!high, !medium, !low, !3, !2, !1, !0)
  working = working.replace(
    /(^|\s)!(high|medium|med|low|none|3|2|1|0)\b/gi,
    (_full, lead: string, token: string) => {
      const lower = token.toLowerCase();
      if (lower === 'high' || lower === '3') priority = 5;
      else if (lower === 'medium' || lower === 'med' || lower === '2') priority = 3;
      else if (lower === 'low' || lower === '1') priority = 1;
      else priority = 0;
      matchedSpans.push({ text: `!${token}`, kind: 'priority' });
      return lead;
    }
  );

  // 3. Repeat keywords
  working = working.replace(
    /\b(every\s+day|daily|every\s+weekday|weekdays|every\s+week|weekly|every\s+month|monthly|every\s+year|yearly)\b/i,
    (match) => {
      const lower = match.toLowerCase();
      if (lower.includes('day') || lower === 'daily') {
        repeat = lower.includes('weekday') ? 'weekdays' : 'daily';
      } else if (lower.includes('week')) {
        repeat = 'weekly';
      } else if (lower.includes('month')) {
        repeat = 'monthly';
      } else if (lower.includes('year')) {
        repeat = 'yearly';
      }
      matchedSpans.push({ text: match, kind: 'repeat' });
      if (!dueDate) dueDate = todayISO();
      return '';
    }
  );

  // 4. Relative & explicit dates
  const today = todayISO();

  working = working.replace(/\b(today|tod)\b/i, (m) => {
    dueDate = today;
    matchedSpans.push({ text: m, kind: 'date' });
    return '';
  });

  working = working.replace(/\b(tomorrow|tmr|tom)\b/i, (m) => {
    dueDate = addDaysISO(today, 1);
    matchedSpans.push({ text: m, kind: 'date' });
    return '';
  });

  working = working.replace(/\bnext\s+week\b/i, (m) => {
    dueDate = addDaysISO(today, 7);
    matchedSpans.push({ text: m, kind: 'date' });
    return '';
  });

  working = working.replace(/\bin\s+(\d+)\s+days?\b/i, (m, countStr: string) => {
    const count = parseInt(countStr, 10);
    if (!Number.isNaN(count)) {
      dueDate = addDaysISO(today, count);
      matchedSpans.push({ text: m, kind: 'date' });
      return '';
    }
    return m;
  });

  working = working.replace(
    /\b(next\s+)?(sunday|sun|monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thu|friday|fri|saturday|sat)\b/i,
    (m, nextPrefix: string | undefined, dayWord: string) => {
      const dayIdx = WEEKDAY_MAP[dayWord.toLowerCase()];
      if (dayIdx !== undefined) {
        dueDate = nextWeekdayISO(dayIdx, Boolean(nextPrefix));
        matchedSpans.push({ text: m, kind: 'date' });
        return '';
      }
      return m;
    }
  );

  // Explicit MM/DD or YYYY-MM-DD
  working = working.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/, (m, y, mo, d) => {
    const dt = new Date(Number(y), Number(mo) - 1, Number(d));
    if (!Number.isNaN(dt.getTime())) {
      dueDate = toISODate(dt);
      matchedSpans.push({ text: m, kind: 'date' });
      return '';
    }
    return m;
  });

  // 5. Time expressions: "at 3pm", "3:30pm", "14:30"
  working = working.replace(
    /\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i,
    (m, hourStr: string, minStr: string | undefined, meridiem: string) => {
      let h = parseInt(hourStr, 10);
      const min = minStr ? parseInt(minStr, 10) : 0;
      if (h >= 1 && h <= 12 && min >= 0 && min < 60) {
        if (meridiem.toLowerCase() === 'pm' && h < 12) h += 12;
        if (meridiem.toLowerCase() === 'am' && h === 12) h = 0;
        dueTime = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        if (!dueDate) dueDate = today;
        matchedSpans.push({ text: m, kind: 'date' });
        return '';
      }
      return m;
    }
  );

  working = working.replace(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i, (m, hStr, mStr) => {
    dueTime = `${String(parseInt(hStr, 10)).padStart(2, '0')}:${mStr}`;
    if (!dueDate) dueDate = today;
    matchedSpans.push({ text: m, kind: 'date' });
    return '';
  });

  const cleanTitle = working.replace(/\s+/g, ' ').trim();

  return {
    cleanTitle: cleanTitle || raw.trim(),
    dueDate,
    dueTime,
    priority,
    repeat,
    tags,
    matchedSpans,
  };
}
