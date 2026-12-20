/**
 * Döngü tahminleri. Bunlar yalnızca takvim hesabına dayalı TAHMİNLERDİR:
 * tıbbi tanı değildir ve gebeliği önleme yöntemi olarak kullanılamaz.
 */
import { addDays, diffDays, type ISODate } from './dates';
import type { CycleSettings, Profile, ReminderState } from './types';

export const MIN_CYCLE = 15;
export const MAX_CYCLE = 60;
export const MIN_PERIOD = 1;
export const MAX_PERIOD = 15;

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Girilmiş regl günlerinden dönem başlangıçlarını bulur (önceki günü regl olmayan günler). */
export function periodStarts(periodDays: ISODate[]): ISODate[] {
  const set = new Set(periodDays);
  return [...set].filter((d) => !set.has(addDays(d, -1))).sort();
}

export function lastPeriodStart(profile: Pick<Profile, 'periodDays'>, today?: ISODate): ISODate | null {
  const starts = periodStarts(profile.periodDays).filter((d) => !today || d <= today);
  return starts.length ? starts[starts.length - 1] : null;
}

/** start'tan itibaren length günlük regl günleri. */
export function periodRange(start: ISODate, length: number): ISODate[] {
  return Array.from({ length }, (_, i) => addDays(start, i));
}

/**
 * Döngü süresi: kullanıcının girdiği ortalama. En az iki tam döngü kaydı varsa
 * son (en fazla 6) döngünün ortalamasıyla harmanlanır; aşırı değerler dikkate alınmaz.
 */
export function effectiveCycleLength(profile: Pick<Profile, 'periodDays'>, cycle: CycleSettings): number {
  const starts = periodStarts(profile.periodDays);
  const gaps: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const gap = diffDays(starts[i - 1], starts[i]);
    if (gap >= MIN_CYCLE && gap <= MAX_CYCLE) gaps.push(gap);
  }
  const recent = gaps.slice(-6);
  if (recent.length < 2) return cycle.cycleLength;
  const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
  return clamp((avg + cycle.cycleLength) / 2, MIN_CYCLE, MAX_CYCLE);
}

export type Prediction = {
  lastStart: ISODate;
  cycleLength: number;
  /** Bugün itibarıyla döngünün kaçıncı günü (1'den başlar). */
  cycleDay: number;
  /** Beklenen (henüz kaydı olmayan) sonraki regl başlangıcı. */
  nextStart: ISODate;
  nextPeriodDays: ISODate[];
  /** Tahmini doğurganlık aralığı (beklenen başlangıçtan ~14 gün önce, ±). */
  fertileStart: ISODate;
  fertileEnd: ISODate;
  ovulation: ISODate;
  /** Beklenen tarih geçti mi (gün sayısı, geçmediyse 0). */
  daysPastExpected: number;
};

export function predict(profile: Profile, today: ISODate): Prediction | null {
  const cycle = profile.cycle;
  if (!cycle) return null;
  const lastStart = lastPeriodStart(profile, today);
  if (!lastStart) return null;
  const cycleLength = effectiveCycleLength(profile, cycle);
  const nextStart = addDays(lastStart, cycleLength);
  const ovulation = addDays(nextStart, -14);
  return {
    lastStart,
    cycleLength,
    cycleDay: diffDays(lastStart, today) + 1,
    nextStart,
    nextPeriodDays: periodRange(nextStart, cycle.periodLength),
    fertileStart: addDays(ovulation, -5),
    fertileEnd: addDays(ovulation, 1),
    ovulation,
    daysPastExpected: Math.max(0, diffDays(nextStart, today)),
  };
}

/** Takvimde gösterilecek gelecek tahmini dönemler (count adet). */
export function upcomingPeriods(profile: Profile, today: ISODate, count = 3) {
  const p = predict(profile, today);
  if (!p || !profile.cycle) return [];
  const result: { start: ISODate; days: ISODate[]; fertileStart: ISODate; fertileEnd: ISODate; ovulation: ISODate }[] = [];
  // Beklenen tarih geçtiyse bir sonraki tahmin bugünden başlatılmaz; geçmiş tahmin aynen kalır
  // (kayıt girilmemesi gecikme anlamına gelmez, yalnızca bilgi yoktur).
  for (let i = 0; i < count; i++) {
    const start = addDays(p.nextStart, p.cycleLength * i);
    const ov = addDays(start, -14);
    result.push({
      start,
      days: periodRange(start, profile.cycle.periodLength),
      fertileStart: addDays(ov, -5),
      fertileEnd: addDays(ov, 1),
      ovulation: ov,
    });
  }
  return result;
}

/**
 * Uygulama içinde nazik kayıt hatırlatması gösterilsin mi?
 * Yalnızca: takip açık, hatırlatmalar açık, beklenen tarih en az 1 gün geçmiş,
 * o tarihten beri regl günü girilmemiş ve kullanıcı ertelememiş.
 */
export function shouldShowLateCheck(
  profile: Profile,
  reminder: ReminderState,
  today: ISODate,
): boolean {
  if (!profile.cycle || !reminder.lateReminders) return false;
  const p = predict(profile, today);
  if (!p || p.daysPastExpected < 1) return false;
  if (reminder.forExpectedStart === p.nextStart && reminder.snoozedUntil && today < reminder.snoozedUntil) {
    return false;
  }
  return true;
}

/** "Henüz başlamadı": ilk seferde 3 gün, sonra 7 gün ertele. */
export function snoozeDays(notYetCount: number): number {
  return notYetCount === 0 ? 3 : 7;
}
