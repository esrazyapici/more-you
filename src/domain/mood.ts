/** Ruh hâli kayıtları için saf yardımcılar (store ve testler kullanır). */
import type { DailyLog, MoodEntry, MoodKey } from './types';

export const MOODS: { key: MoodKey; emoji: string }[] = [
  { key: 'happy', emoji: '🙂' },
  { key: 'cheerful', emoji: '😊' },
  { key: 'calm', emoji: '😌' },
  { key: 'neutral', emoji: '😐' },
  { key: 'sad', emoji: '😔' },
  { key: 'anxious', emoji: '😟' },
  { key: 'tired', emoji: '😩' },
  { key: 'sleepy', emoji: '🥱' },
  { key: 'inPain', emoji: '🤕' },
  { key: 'irritated', emoji: '😣' },
];

export const MOOD_EMOJI: Record<MoodKey, string> = Object.fromEntries(MOODS.map((m) => [m.key, m.emoji])) as Record<
  MoodKey,
  string
>;

export function isValidTime(v: string): boolean {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
}

export function nowTime(d = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Saati olanlar saate göre, olmayanlar ekleniş sırasına göre (saatliler önce). */
export function sortEntries(entries: MoodEntry[]): MoodEntry[] {
  return [...entries].sort((a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time) || a.createdAt.localeCompare(b.createdAt);
    if (a.time) return -1;
    if (b.time) return 1;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

/** Günde hiçbir bilgi yoksa kayıt tutulmaz; boş gün "boş" kalır. */
export function isEmptyLog(log: DailyLog | undefined | null): boolean {
  if (!log) return true;
  return (
    !(log.moodEntries && log.moodEntries.length) &&
    log.mood === undefined &&
    log.energy === undefined &&
    log.pain === undefined &&
    !(log.symptoms && log.symptoms.length) &&
    !log.note
  );
}

function clean(entry: MoodEntry): MoodEntry {
  const e: MoodEntry = { id: entry.id, moods: [...new Set(entry.moods)], createdAt: entry.createdAt };
  if (entry.time && isValidTime(entry.time)) e.time = entry.time;
  const note = entry.note?.trim();
  if (note) e.note = note;
  return e;
}

/** Kaydı ekler veya (aynı id varsa) günceller. En az bir emoji gerekir. */
export function upsertEntry(log: DailyLog | undefined, entry: MoodEntry): DailyLog {
  const base: DailyLog = log ?? { symptoms: [] };
  if (!entry.moods.length) return base;
  const list = (base.moodEntries ?? []).filter((e) => e.id !== entry.id);
  return { ...base, moodEntries: sortEntries([...list, clean(entry)]) };
}

/** Kaydı siler; gün tamamen boşalırsa null döner. */
export function removeEntry(log: DailyLog | undefined, entryId: string): DailyLog | null {
  if (!log) return null;
  const moodEntries = (log.moodEntries ?? []).filter((e) => e.id !== entryId);
  const next: DailyLog = { ...log, moodEntries };
  if (!moodEntries.length) delete next.moodEntries;
  return isEmptyLog(next) ? null : next;
}

/** Bir günde seçilmiş tüm emojiler (tekrarsız, kayıt sırasına göre). */
export function dayMoods(log: DailyLog | undefined): MoodKey[] {
  return [...new Set((log?.moodEntries ?? []).flatMap((e) => e.moods))];
}
