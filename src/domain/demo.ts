/**
 * Örnek (demo) veriler: döngüsünü takip eden bir kadın profili ve onu takip eden
 * (izin verilen bilgileri gören) bir erkek profili. Tarihler bugüne göre hesaplanır.
 * Tüm isimler ve kayıtlar uydurmadır.
 */
import { periodRange } from './cycle';
import { addDays, type ISODate } from './dates';
import { upsertEntry } from './mood';
import {
  defaultReminderState,
  emptyPermissions,
  type AppState,
  type DailyLog,
  type Language,
  type MoodKey,
  type Profile,
} from './types';

/** Her çalıştırmada aynı sonucu veren basit sözde rastgele üretici. */
function rng(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

const NOTES: Record<Language, string[]> = {
  tr: ['Sabah yürüyüşü iyi geldi', 'Toplantı yorucuydu', 'Arkadaşlarla kahve', 'Erken uyudum', 'Biraz başım ağrıdı'],
  en: ['Morning walk felt good', 'Long meeting today', 'Coffee with friends', 'Went to bed early', 'Slight headache'],
};

/** Son günlere sabit gün notları: (kaç gün önce, not). */
const DAY_NOTES: Record<Language, [number, string][]> = {
  tr: [
    [0, 'Bugün biraz yorgunum, akşam erken yatmayı düşünüyorum.'],
    [2, 'İşte yoğun bir gündü ama akşam yürüyüşü iyi geldi.'],
    [5, 'Annemle uzun bir telefon görüşmesi yaptık, keyfim yerinde.'],
  ],
  en: [
    [0, 'A bit tired today, planning to go to bed early.'],
    [2, 'Busy day at work, but the evening walk helped.'],
    [5, 'Had a long call with my mom, feeling good.'],
  ],
};

const CALM_MOODS: MoodKey[][] = [['happy'], ['calm'], ['cheerful', 'calm'], ['neutral'], ['happy', 'cheerful'], ['tired']];
const PERIOD_MOODS: MoodKey[][] = [['tired'], ['inPain', 'tired'], ['sleepy'], ['irritated'], ['calm'], ['sad']];

function addMoods(
  log: DailyLog | undefined,
  day: ISODate,
  random: () => number,
  options: MoodKey[][],
  notes: string[],
  count: number,
): DailyLog | undefined {
  let next = log;
  const times = ['08:30', '13:15', '18:45', '22:00'];
  for (let i = 0; i < count; i++) {
    next = upsertEntry(next, {
      id: `${day}-${i}`,
      moods: options[Math.floor(random() * options.length)],
      time: random() < 0.8 ? times[i] : undefined,
      note: random() < 0.25 ? notes[Math.floor(random() * notes.length)] : undefined,
      createdAt: `${day}T0${i}:00:00.000Z`,
    });
  }
  return next;
}

export const DEMO_IDS = { female: 'demo-elif', male: 'demo-mert' } as const;

export function buildDemoState(language: Language, today: ISODate): AppState {
  const random = rng(42);
  const notes = NOTES[language];

  // Kadın profili: son başlangıç 11 gün önce; önceki döngüler 27-29 gün.
  const lastStart = addDays(today, -11);
  const starts = [addDays(lastStart, -28 - 27 - 29), addDays(lastStart, -28 - 27), addDays(lastStart, -28), lastStart];
  const lengths = [5, 4, 5, 5];
  const periodDays = starts.flatMap((s, i) => periodRange(s, lengths[i])).filter((d) => d <= today);

  const elifLogs: Record<ISODate, DailyLog> = {};
  for (let i = 75; i >= 0; i--) {
    const day = addDays(today, -i);
    const onPeriod = periodDays.includes(day);
    // Bazı günler bilerek boş bırakılır: boş gün bir anlam taşımaz.
    const keep = DAY_NOTES[language].some(([ago]) => ago === i);
    if (i > 0 && !keep && random() < 0.3) continue;
    let log: DailyLog | undefined = { symptoms: [] };
    if (onPeriod) {
      log.pain = Math.min(3, 1 + Math.floor(random() * 3));
      log.symptoms = random() < 0.6 ? ['cramps', 'fatigue'] : ['backPain'];
      log.energy = 2;
    } else if (random() < 0.4) {
      log.energy = 3 + Math.floor(random() * 3);
    }
    log = addMoods(log, day, random, onPeriod ? PERIOD_MOODS : CALM_MOODS, notes, i === 0 ? 1 : 1 + Math.floor(random() * 2));
    const dayNote = DAY_NOTES[language].find(([ago]) => ago === i);
    if (log && dayNote) log = { ...log, note: dayNote[1] };
    if (log) elifLogs[day] = log;
  }

  const mertLogs: Record<ISODate, DailyLog> = {};
  for (let i = 30; i >= 0; i--) {
    const day = addDays(today, -i);
    if (i > 0 && random() < 0.45) continue;
    const log = addMoods({ symptoms: [] }, day, random, CALM_MOODS, notes, 1);
    if (log) mertLogs[day] = log;
  }

  const mert: Profile = {
    id: DEMO_IDS.male,
    name: 'Mert',
    gender: 'male',
    isOwner: false,
    cycle: null,
    periodDays: [],
    logs: mertLogs,
    invites: [],
  };

  const elif: Profile = {
    id: DEMO_IDS.female,
    name: 'Elif',
    gender: 'female',
    isOwner: true,
    cycle: { cycleLength: 28, periodLength: 5, goal: 'unsure' },
    periodDays,
    logs: elifLogs,
    invites: [
      {
        id: 'demo-invite-mert',
        name: 'Mert',
        code: 'DEMO-2026',
        createdAt: `${addDays(today, -40)}T10:00:00.000Z`,
        // Yalnızca açıkça seçilenler paylaşılır: doğurganlık ve notlar açık; ağrı ve belirtiler kapalı.
        permissions: {
          ...emptyPermissions(),
          periodDates: true,
          predictions: true,
          fertileWindow: true,
          supportReminders: true,
          mood: true,
          notes: true,
        },
        revoked: false,
        profileId: mert.id,
      },
    ],
  };

  return {
    version: 1,
    language,
    setupDone: true,
    activeProfileId: elif.id,
    profiles: [elif, mert],
    reminders: { [elif.id]: defaultReminderState(), [mert.id]: defaultReminderState() },
    settings: { detailedNotifications: false, notifyHour: 10, moodReminder: false, moodReminderTime: '20:00' },
  };
}
