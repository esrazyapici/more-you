/**
 * Hangi yerel bildirimlerin planlanacağını hesaplar (platformdan bağımsız, test edilebilir).
 * - Kayıt hatırlatması: beklenen tarihten 1 ve 4 gün sonra (ertelendiyse erteleme bitiminde).
 * - Doğurganlık bildirimi: yalnızca kullanıcı açtıysa, tahmini aralığın ilk günü.
 */
import { predict, upcomingPeriods } from '@/domain/cycle';
import { addDays, fromISO, type ISODate } from '@/domain/dates';
import { defaultReminderState, type AppState, type PregnancyGoal } from '@/domain/types';

export type PlannedNotification = {
  key: string;
  kind: 'late' | 'fertile';
  profileId: string;
  profileName: string;
  date: Date;
  goal?: PregnancyGoal | null;
};

export const LATE_OFFSETS = [1, 4];

function at(day: ISODate, hour: number): Date {
  const d = fromISO(day);
  d.setHours(hour, 0, 0, 0);
  return d;
}

export function planNotifications(state: AppState, now: Date): PlannedNotification[] {
  const result: PlannedNotification[] = [];
  const hour = state.settings.notifyHour;
  const todayDate = new Date(now);
  const today = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;

  for (const profile of state.profiles) {
    if (!profile.cycle) continue;
    const reminder = state.reminders[profile.id] ?? defaultReminderState();
    const p = predict(profile, today);
    if (!p) continue;

    if (reminder.lateReminders) {
      const snoozed =
        reminder.forExpectedStart === p.nextStart && reminder.snoozedUntil ? reminder.snoozedUntil : null;
      const days = LATE_OFFSETS.map((o) => addDays(p.nextStart, o));
      if (snoozed) days.push(snoozed);
      for (const day of [...new Set(days)]) {
        if (snoozed && day < snoozed) continue;
        const date = at(day, hour);
        if (date.getTime() <= now.getTime()) continue;
        result.push({ key: `late:${profile.id}:${day}`, kind: 'late', profileId: profile.id, profileName: profile.name, date });
      }
    }

    if (reminder.fertileReminders) {
      for (const up of upcomingPeriods(profile, today, 2)) {
        const date = at(up.fertileStart, hour);
        if (date.getTime() <= now.getTime()) continue;
        result.push({
          key: `fertile:${profile.id}:${up.fertileStart}`,
          kind: 'fertile',
          profileId: profile.id,
          profileName: profile.name,
          date,
          goal: profile.cycle.goal,
        });
      }
    }
  }
  return result.sort((a, b) => a.date.getTime() - b.date.getTime());
}
