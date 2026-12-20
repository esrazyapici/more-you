import { describe, expect, it } from '@jest/globals';

import { periodRange } from '@/domain/cycle';
import { defaultReminderState, type AppState, type Profile } from '@/domain/types';

import { planNotifications } from '../plan';

function state(overrides: Partial<ReturnType<typeof defaultReminderState>> = {}): AppState {
  const profile: Profile = {
    id: 'p1',
    name: 'Deniz',
    gender: 'female',
    isOwner: true,
    cycle: { cycleLength: 28, periodLength: 5, goal: 'avoiding' },
    periodDays: periodRange('2026-01-01', 5),
    logs: {},
    invites: [],
  };
  return {
    version: 1,
    language: 'tr',
    setupDone: true,
    activeProfileId: 'p1',
    profiles: [profile],
    reminders: { p1: { ...defaultReminderState(), ...overrides } },
    settings: { detailedNotifications: false, notifyHour: 10, moodReminder: false, moodReminderTime: '20:00' },
  };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

describe('planNotifications', () => {
  it('plans late reminders 1 and 4 days after the expected date', () => {
    const plan = planNotifications(state(), new Date(2026, 0, 10, 9));
    const late = plan.filter((n) => n.kind === 'late');
    expect(late.map((n) => n.key)).toEqual(['late:p1:2026-01-30', 'late:p1:2026-02-02']);
    expect(late[0].date.getHours()).toBe(10);
  });

  it('skips reminders in the past', () => {
    const plan = planNotifications(state(), new Date(2026, 0, 31, 12));
    expect(plan.map((n) => n.key)).toEqual(['late:p1:2026-02-02']);
  });

  it('moves reminders after a snooze', () => {
    const plan = planNotifications(
      state({ forExpectedStart: '2026-01-29', snoozedUntil: '2026-02-06', notYetCount: 2 }),
      new Date(2026, 0, 31, 12),
    );
    expect(plan.map((n) => n.key)).toEqual(['late:p1:2026-02-06']);
  });

  it('plans nothing when reminders are off', () => {
    expect(planNotifications(state({ lateReminders: false }), new Date(2026, 0, 10))).toEqual([]);
  });

  it('plans fertile notifications only when turned on, with the goal attached', () => {
    const plan = planNotifications(state({ lateReminders: false, fertileReminders: true }), new Date(2026, 0, 1, 12));
    expect(plan.every((n) => n.kind === 'fertile')).toBe(true);
    expect(plan.map((n) => iso(new Date(n.date.getTime() - n.date.getTimezoneOffset() * 60000)))).toEqual([
      '2026-01-10',
      '2026-02-07',
    ]);
    expect(plan[0].goal).toBe('avoiding');
  });
});
