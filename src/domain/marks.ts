/**
 * Takvim işaretleri. Başka bir profilin paylaştığı günler gösterilirken yalnızca
 * izin verilen türler hesaplanır (regl tarihleri / tahminler / doğurganlık aralığı).
 */
import { upcomingPeriods } from './cycle';
import { addDays, type ISODate } from './dates';
import type { Profile, SharePermissions } from './types';

export type MarkVisibility = Pick<SharePermissions, 'periodDates' | 'predictions' | 'fertileWindow'>;

export const ALL_MARKS: MarkVisibility = { periodDates: true, predictions: true, fertileWindow: true };

export type CalendarMarks = {
  period: Set<ISODate>;
  predicted: Set<ISODate>;
  fertile: Set<ISODate>;
  /** Tahmini doğurganlığın en yüksek olduğu gün (tahmini yumurtlama). */
  peak: Set<ISODate>;
};

export function calendarMarks(source: Profile, today: ISODate, show: MarkVisibility = ALL_MARKS): CalendarMarks {
  const period = new Set(show.periodDates ? source.periodDays : []);
  const predicted = new Set<ISODate>();
  const fertile = new Set<ISODate>();
  const peak = new Set<ISODate>();
  if (show.predictions || show.fertileWindow) {
    for (const u of upcomingPeriods(source, today, 8)) {
      if (show.predictions) u.days.forEach((d) => predicted.add(d));
      if (show.fertileWindow) {
        for (let d = u.fertileStart; d <= u.fertileEnd; d = addDays(d, 1)) fertile.add(d);
        peak.add(u.ovulation);
      }
    }
  }
  return { period, predicted, fertile, peak };
}

export type DayKind = 'period' | 'predicted' | 'peak' | 'fertile' | null;

/** Bir gün için öncelikli işaret: kayıtlı regl > tahmini regl > en yüksek > doğurganlık. */
export function dayKind(marks: CalendarMarks, iso: ISODate): DayKind {
  if (marks.period.has(iso)) return 'period';
  if (marks.predicted.has(iso)) return 'predicted';
  if (marks.peak.has(iso)) return 'peak';
  if (marks.fertile.has(iso)) return 'fertile';
  return null;
}
