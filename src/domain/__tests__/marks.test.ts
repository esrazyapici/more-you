import { describe, expect, it } from '@jest/globals';

import { periodRange } from '../cycle';
import { calendarMarks, dayKind } from '../marks';
import type { Profile } from '../types';

const elif: Profile = {
  id: 'e',
  name: 'Elif',
  gender: 'female',
  isOwner: true,
  cycle: { cycleLength: 28, periodLength: 5, goal: null },
  periodDays: periodRange('2026-12-09', 5),
  logs: {},
  invites: [],
};
const today = '2026-12-20';

describe('calendarMarks', () => {
  it('marks logged, predicted, fertile and peak days', () => {
    const m = calendarMarks(elif, today);
    expect(dayKind(m, '2026-12-10')).toBe('period');
    expect(dayKind(m, '2027-01-06')).toBe('predicted');
    // Sonraki dönem 6 Ocak → tahmini yumurtlama 23 Aralık, aralık 18–24 Aralık
    expect(dayKind(m, '2026-12-23')).toBe('peak');
    expect(dayKind(m, '2026-12-18')).toBe('fertile');
    expect(dayKind(m, '2026-12-25')).toBeNull();
  });

  it('only includes what the share permissions allow', () => {
    const onlyPeriods = calendarMarks(elif, today, { periodDates: true, predictions: false, fertileWindow: false });
    expect(onlyPeriods.period.size).toBe(5);
    expect(onlyPeriods.predicted.size).toBe(0);
    expect(onlyPeriods.fertile.size).toBe(0);
    expect(onlyPeriods.peak.size).toBe(0);

    const onlyFertile = calendarMarks(elif, today, { periodDates: false, predictions: false, fertileWindow: true });
    expect(onlyFertile.period.size).toBe(0);
    expect(onlyFertile.predicted.size).toBe(0);
    expect(dayKind(onlyFertile, '2026-12-23')).toBe('peak');
  });

  it('shows nothing when the source has no cycle', () => {
    const m = calendarMarks({ ...elif, cycle: null, periodDays: [] }, today);
    expect(m.predicted.size + m.fertile.size + m.period.size).toBe(0);
  });
});
