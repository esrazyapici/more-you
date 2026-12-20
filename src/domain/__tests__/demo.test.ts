import { describe, expect, it } from '@jest/globals';

import { predict } from '../cycle';
import { buildDemoState, DEMO_IDS } from '../demo';
import { isEmptyLog } from '../mood';
import { sharesFor } from '../partner';

const today = '2026-12-20';

describe('demo data', () => {
  const state = buildDemoState('tr', today);
  const elif = state.profiles.find((p) => p.id === DEMO_IDS.female)!;
  const mert = state.profiles.find((p) => p.id === DEMO_IDS.male)!;

  it('has a female profile with a tracked cycle and a male profile without one', () => {
    expect(elif.gender).toBe('female');
    expect(predict(elif, today)?.cycleDay).toBe(12);
    expect(mert.gender).toBe('male');
    expect(mert.cycle).toBeNull();
    expect(state.setupDone).toBe(true);
  });

  it('never stores future period days or empty logs', () => {
    expect(elif.periodDays.every((d) => d <= today)).toBe(true);
    for (const p of state.profiles) expect(Object.values(p.logs).some((l) => isEmptyLog(l))).toBe(false);
  });

  it('leaves some days without entries', () => {
    expect(Object.keys(elif.logs).length).toBeLessThan(76);
  });

  it('shares only explicitly allowed items with Mert (notes included, pain and symptoms not)', () => {
    const shares = sharesFor(state, mert.id);
    expect(shares).toHaveLength(1);
    const perms = shares[0].invite.permissions;
    expect(perms.mood).toBe(true);
    expect(perms.pain).toBe(false);
    expect(perms.symptoms).toBe(false);
    expect(perms.notes).toBe(true);
    expect(Object.values(elif.logs).filter((l) => l.note).length).toBeGreaterThanOrEqual(3);
    expect(sharesFor(state, elif.id)).toHaveLength(0);
  });

  it('hides shares once the permission is revoked', () => {
    const revoked = {
      ...state,
      profiles: state.profiles.map((p) => ({ ...p, invites: p.invites.map((i) => ({ ...i, revoked: true })) })),
    };
    expect(sharesFor(revoked, mert.id)).toHaveLength(0);
  });

  it('tells a consistent story: notes that mention the other person match their entries that day', () => {
    const notesOf = (l: (typeof elif.logs)[string]) => [l.note ?? '', ...(l.moodEntries ?? []).map((e) => e.note ?? '')].join(' ');
    for (const [day, log] of Object.entries(elif.logs)) {
      if (notesOf(log).includes('Mert')) expect(mert.logs[day]).toBeDefined();
    }
    for (const [day, log] of Object.entries(mert.logs)) {
      if (notesOf(log).includes('Elif')) expect(elif.logs[day]).toBeDefined();
    }
  });

  it('uses moods that fit the cycle phase (in pain only on period days)', () => {
    for (const [day, log] of Object.entries(elif.logs)) {
      const moods = (log.moodEntries ?? []).flatMap((e) => e.moods);
      if (moods.includes('inPain') || log.pain !== undefined) expect(elif.periodDays).toContain(day);
    }
  });

  it('has a coherent today for both profiles', () => {
    const elifToday = elif.logs[today].moodEntries!.flatMap((e) => e.moods);
    expect(elifToday).not.toContain('tired');
    expect(mert.logs[today].moodEntries![0].note?.toLocaleLowerCase('tr')).toContain('kahvaltı');
  });

  it('is deterministic', () => {
    expect(JSON.stringify(buildDemoState('tr', today))).toBe(JSON.stringify(state));
  });
});
