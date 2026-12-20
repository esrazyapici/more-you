import { describe, expect, it } from '@jest/globals';

import { dayMoods, isEmptyLog, isValidTime, removeEntry, sortEntries, upsertEntry } from '../mood';
import type { MoodEntry } from '../types';

const e = (id: string, moods: MoodEntry['moods'], time?: string, createdAt = '2026-12-20T10:00:00Z'): MoodEntry => ({
  id,
  moods,
  time,
  createdAt,
});

describe('mood entries', () => {
  it('adds several entries to the same day, sorted by time', () => {
    let log = upsertEntry(undefined, e('a', ['tired'], '18:30'));
    log = upsertEntry(log, e('b', ['happy', 'calm'], '09:15'));
    log = upsertEntry(log, e('c', ['neutral']));
    expect(log.moodEntries!.map((x) => x.id)).toEqual(['b', 'a', 'c']);
    expect(dayMoods(log)).toEqual(['happy', 'calm', 'tired', 'neutral']);
  });

  it('updates an existing entry instead of duplicating it', () => {
    let log = upsertEntry(undefined, e('a', ['sad'], '08:00'));
    log = upsertEntry(log, { ...e('a', ['calm'], '08:00'), note: '  yürüyüş  ' });
    expect(log.moodEntries).toHaveLength(1);
    expect(log.moodEntries![0].moods).toEqual(['calm']);
    expect(log.moodEntries![0].note).toBe('yürüyüş');
  });

  it('ignores an entry without any mood and drops invalid times', () => {
    expect(upsertEntry(undefined, e('a', [])).moodEntries).toBeUndefined();
    expect(upsertEntry(undefined, e('a', ['calm'], '25:00')).moodEntries![0].time).toBeUndefined();
  });

  it('removes entries and empties the day when nothing is left', () => {
    const log = upsertEntry(upsertEntry(undefined, e('a', ['sad'])), e('b', ['calm']));
    const one = removeEntry(log, 'a');
    expect(one!.moodEntries!.map((x) => x.id)).toEqual(['b']);
    expect(removeEntry(one!, 'b')).toBeNull();
  });

  it('keeps the other entries of the day when the last mood is removed', () => {
    const log = upsertEntry({ symptoms: ['cramps'] }, e('a', ['inPain']));
    expect(removeEntry(log, 'a')).toEqual({ symptoms: ['cramps'] });
  });

  it('treats a day without information as empty (no assumed mood)', () => {
    expect(isEmptyLog(undefined)).toBe(true);
    expect(isEmptyLog({ symptoms: [] })).toBe(true);
    expect(isEmptyLog({ symptoms: [], moodEntries: [] })).toBe(true);
    expect(dayMoods(undefined)).toEqual([]);
  });

  it('validates times and sorts untimed entries by creation', () => {
    expect(isValidTime('07:05')).toBe(true);
    expect(isValidTime('7:05')).toBe(false);
    const sorted = sortEntries([e('x', ['calm'], undefined, '2026-12-20T12:00:00Z'), e('y', ['sad'], undefined, '2026-12-20T09:00:00Z')]);
    expect(sorted.map((s) => s.id)).toEqual(['y', 'x']);
  });
});
