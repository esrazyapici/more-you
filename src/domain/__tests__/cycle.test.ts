import { describe, expect, it } from '@jest/globals';

import {
  effectiveCycleLength,
  lastPeriodStart,
  periodRange,
  periodStarts,
  predict,
  shouldShowLateCheck,
  snoozeDays,
  upcomingPeriods,
} from '../cycle';
import { addDays, diffDays } from '../dates';
import { defaultReminderState, type CycleSettings, type Profile } from '../types';

function profile(periodDays: string[], cycle: CycleSettings | null = { cycleLength: 28, periodLength: 5, goal: null }): Profile {
  return { id: 'p1', name: 'Deniz', gender: 'female', isOwner: true, cycle, periodDays, logs: {}, invites: [] };
}

describe('dates', () => {
  it('adds days across month and DST boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2);
    expect(diffDays('2026-01-29', '2026-02-02')).toBe(4);
    expect(diffDays('2026-02-27', '2026-03-01')).toBe(2);
    expect(diffDays('2025-12-31', '2026-01-01')).toBe(1);
  });
});

describe('periodStarts', () => {
  it('finds the first day of each run of period days', () => {
    const days = [...periodRange('2026-01-01', 5), ...periodRange('2026-01-29', 4), '2026-01-02'];
    expect(periodStarts(days)).toEqual(['2026-01-01', '2026-01-29']);
  });

  it('returns an empty list when nothing is logged', () => {
    expect(periodStarts([])).toEqual([]);
  });

  it('ignores future starts when a reference day is given', () => {
    const p = profile([...periodRange('2026-01-01', 3), ...periodRange('2026-02-01', 3)]);
    expect(lastPeriodStart(p, '2026-01-20')).toBe('2026-01-01');
  });
});

describe('effectiveCycleLength', () => {
  it('uses the entered average with fewer than two full cycles', () => {
    const p = profile([...periodRange('2026-01-01', 5), ...periodRange('2026-01-31', 5)]);
    expect(effectiveCycleLength(p, p.cycle!)).toBe(28);
  });

  it('blends recent cycle lengths with the entered average', () => {
    // Döngüler 32 gün; girilen 28 → (32 + 28) / 2 = 30
    const p = profile([
      ...periodRange('2026-01-01', 4),
      ...periodRange('2026-02-02', 4),
      ...periodRange('2026-03-06', 4),
    ]);
    expect(effectiveCycleLength(p, p.cycle!)).toBe(30);
  });

  it('ignores implausible gaps', () => {
    const p = profile([...periodRange('2026-01-01', 3), ...periodRange('2026-01-08', 3), ...periodRange('2026-05-01', 3)]);
    expect(effectiveCycleLength(p, p.cycle!)).toBe(28);
  });
});

describe('predict', () => {
  it('returns null when tracking is off', () => {
    expect(predict(profile(periodRange('2026-01-01', 5), null), '2026-01-10')).toBeNull();
  });

  it('returns null without any period entry', () => {
    expect(predict(profile([]), '2026-01-10')).toBeNull();
  });

  it('computes cycle day, next start and fertile window', () => {
    const p = predict(profile(periodRange('2026-01-01', 5)), '2026-01-10')!;
    expect(p.cycleDay).toBe(10);
    expect(p.nextStart).toBe('2026-01-29');
    expect(p.nextPeriodDays).toHaveLength(5);
    expect(p.ovulation).toBe('2026-01-15');
    expect(p.fertileStart).toBe('2026-01-10');
    expect(p.fertileEnd).toBe('2026-01-16');
    expect(p.daysPastExpected).toBe(0);
  });

  it('reports days past the expected date without changing the estimate', () => {
    const p = predict(profile(periodRange('2026-01-01', 5)), '2026-02-02')!;
    expect(p.nextStart).toBe('2026-01-29');
    expect(p.daysPastExpected).toBe(4);
  });
});

describe('upcomingPeriods', () => {
  it('lists consecutive estimated periods', () => {
    const list = upcomingPeriods(profile(periodRange('2026-01-01', 5)), '2026-01-10', 3);
    expect(list.map((u) => u.start)).toEqual(['2026-01-29', '2026-02-26', '2026-03-26']);
    expect(list[1].days).toHaveLength(5);
  });

  it('is empty when tracking is off', () => {
    expect(upcomingPeriods(profile([], null), '2026-01-10')).toEqual([]);
  });
});

describe('shouldShowLateCheck', () => {
  const p = profile(periodRange('2026-01-01', 5));

  it('stays hidden before or on the expected date', () => {
    expect(shouldShowLateCheck(p, defaultReminderState(), '2026-01-29')).toBe(false);
  });

  it('shows one day after the expected date', () => {
    expect(shouldShowLateCheck(p, defaultReminderState(), '2026-01-30')).toBe(true);
  });

  it('respects turned-off reminders', () => {
    expect(shouldShowLateCheck(p, { ...defaultReminderState(), lateReminders: false }, '2026-01-30')).toBe(false);
  });

  it('respects a snooze for the same expected start', () => {
    const r = { ...defaultReminderState(), forExpectedStart: '2026-01-29', snoozedUntil: '2026-02-02', notYetCount: 1 };
    expect(shouldShowLateCheck(p, r, '2026-02-01')).toBe(false);
    expect(shouldShowLateCheck(p, r, '2026-02-02')).toBe(true);
  });

  it('shows again once a new period is logged and later passes', () => {
    const withNew = profile([...periodRange('2026-01-01', 5), ...periodRange('2026-01-30', 5)]);
    expect(shouldShowLateCheck(withNew, defaultReminderState(), '2026-02-05')).toBe(false);
  });

  it('never shows when tracking is off', () => {
    expect(shouldShowLateCheck(profile([], null), defaultReminderState(), '2026-03-01')).toBe(false);
  });
});

describe('snoozeDays', () => {
  it('waits 3 days the first time and 7 days afterwards', () => {
    expect(snoozeDays(0)).toBe(3);
    expect(snoozeDays(1)).toBe(7);
    expect(snoozeDays(5)).toBe(7);
  });
});
