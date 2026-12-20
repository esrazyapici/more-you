/**
 * Örnek (demo) veriler: döngüsünü takip eden Elif ve onun paylaştıklarını gören Mert.
 * Tarihler bugüne göre hesaplanır. Tüm isimler ve kayıtlar uydurmadır.
 *
 * Tutarlılık kuralları:
 * - Son 12 gün elle yazılmış ortak bir senaryodur; Elif'in ve Mert'in kayıtları birbirini tutar
 *   (aynı gün birlikte yürüyüş, film vb.).
 * - Daha eski günlerde ruh hâli, not, enerji ve ağrı her zaman döngü evresine uygun seçilir;
 *   bir notun anlamı, aynı kayıttaki emojilerle çelişmez.
 */
import { periodRange } from './cycle';
import { addDays, diffDays, type ISODate } from './dates';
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

type Text = { tr: string; en: string };
type EntryTpl = { time?: string; moods: MoodKey[]; note?: Text };
type DayTpl = {
  entries: EntryTpl[];
  note?: Text;
  pain?: number;
  energy?: number;
  symptoms?: string[];
};

/** Her çalıştırmada aynı sonucu veren basit sözde rastgele üretici. */
function rng(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

// ---------------------------------------------------------------------------
// Son 12 gün: ortak senaryo. Anahtar = kaç gün önce. Bugün Elif'in döngüsünün 12. günü.
// ---------------------------------------------------------------------------

const ELIF_STORY: Record<number, DayTpl> = {
  11: {
    // Döngünün 1. günü
    entries: [
      { time: '09:00', moods: ['inPain', 'tired'], note: { tr: 'Sancı başladı, sıcak su torbası iyi geldi.', en: 'Cramps started, the hot water bottle helped.' } },
      { time: '21:00', moods: ['calm'], note: { tr: 'Mert bitki çayı yaptı, akşamı evde dinlenerek geçirdik.', en: 'Mert made herbal tea, we had a quiet evening at home.' } },
    ],
    pain: 2,
    energy: 2,
    symptoms: ['cramps', 'fatigue'],
  },
  10: {
    entries: [
      { time: '08:30', moods: ['tired', 'sleepy'] },
      { time: '20:30', moods: ['calm'], note: { tr: 'Akşam yemeğini Mert hazırladı, erken yattım.', en: 'Mert cooked dinner, I went to bed early.' } },
    ],
    pain: 2,
    energy: 2,
    symptoms: ['cramps', 'backPain'],
  },
  9: {
    entries: [{ time: '13:00', moods: ['irritated'], note: { tr: 'Gün biraz uzun geldi.', en: 'The day felt a bit long.' } }],
    pain: 1,
    energy: 2,
    symptoms: ['bloating'],
  },
  8: {
    entries: [
      { time: '10:00', moods: ['neutral'] },
      { time: '21:30', moods: ['calm', 'happy'], note: { tr: 'Mert’le film izledik, iyi geldi.', en: 'Watched a movie with Mert, it felt good.' } },
    ],
    pain: 1,
    energy: 3,
  },
  7: { entries: [{ time: '09:15', moods: ['calm'] }], energy: 3 },
  6: { entries: [] }, // Kayıt yok: boş gün bir anlam taşımaz.
  5: {
    entries: [{ time: '08:30', moods: ['cheerful', 'calm'], note: { tr: 'Mert’le sabah yürüyüşüne çıktık.', en: 'Went for a morning walk with Mert.' } }],
    note: { tr: 'Annemle uzun bir telefon görüşmesi yaptık, keyfim yerinde.', en: 'Had a long call with my mom, feeling good.' },
    energy: 4,
  },
  4: {
    entries: [{ time: '18:45', moods: ['tired'], note: { tr: 'Toplantı yorucuydu.', en: 'The meeting was exhausting.' } }],
    energy: 2,
  },
  3: { entries: [{ time: '12:30', moods: ['happy'] }], energy: 4 },
  2: {
    entries: [
      { time: '08:30', moods: ['neutral'] },
      { time: '20:00', moods: ['calm'], note: { tr: 'Akşam Mert’le yürüdük, kafam dağıldı.', en: 'Evening walk with Mert cleared my head.' } },
    ],
    note: { tr: 'İşte yoğun bir gündü ama akşam yürüyüşü iyi geldi.', en: 'Busy day at work, but the evening walk helped.' },
    energy: 3,
  },
  1: { entries: [] },
  0: {
    entries: [
      { time: '08:30', moods: ['cheerful'], note: { tr: 'Güzel uyudum, enerjim yerinde.', en: 'Slept well, lots of energy.' } },
      { time: '10:00', moods: ['happy'], note: { tr: 'Mert kahvaltı hazırladı.', en: 'Mert made breakfast.' } },
    ],
    note: { tr: 'Bugün kendimi iyi hissediyorum, öğleden sonra kitap okumayı düşünüyorum.', en: 'Feeling good today, planning to read in the afternoon.' },
    energy: 5,
  },
};

const MERT_STORY: Record<number, DayTpl> = {
  11: { entries: [{ time: '20:00', moods: ['calm'], note: { tr: 'Elif’e bitki çayı yaptım, akşamı evde geçirdik.', en: 'Made Elif herbal tea, we stayed in tonight.' } }] },
  10: { entries: [{ time: '19:30', moods: ['neutral'], note: { tr: 'Akşam yemeğini ben hazırladım.', en: 'I cooked dinner.' } }] },
  9: { entries: [] },
  8: { entries: [{ time: '21:30', moods: ['happy'], note: { tr: 'Elif’le film izledik.', en: 'Watched a movie with Elif.' } }] },
  7: { entries: [{ time: '18:00', moods: ['tired'], note: { tr: 'Uzun bir iş günüydü.', en: 'Long day at work.' } }] },
  6: { entries: [{ time: '11:00', moods: ['happy'], note: { tr: 'Spor salonuna gittim.', en: 'Went to the gym.' } }] },
  5: { entries: [{ time: '08:30', moods: ['happy', 'cheerful'], note: { tr: 'Sabah Elif’le yürüyüşe çıktık.', en: 'Morning walk with Elif.' } }] },
  4: { entries: [{ time: '19:00', moods: ['neutral'] }] },
  3: { entries: [] },
  2: { entries: [{ time: '20:00', moods: ['calm'], note: { tr: 'Akşam birlikte yürüdük.', en: 'Evening walk together.' } }] },
  1: { entries: [{ time: '16:00', moods: ['cheerful'], note: { tr: 'Arkadaşlarla maç izledim.', en: 'Watched the game with friends.' } }] },
  0: { entries: [{ time: '09:30', moods: ['happy'], note: { tr: 'Kahvaltıyı ben hazırladım.', en: 'I made breakfast.' } }] },
};

// ---------------------------------------------------------------------------
// Daha eski günler: evreye uygun şablonlar. Not her zaman emojilerle uyumludur.
// ---------------------------------------------------------------------------

type Phase = 'period' | 'follicular' | 'ovulation' | 'luteal' | 'premenstrual';

const PHASE_ENTRIES: Record<Phase, EntryTpl[]> = {
  period: [
    { moods: ['inPain', 'tired'], note: { tr: 'Sancı vardı, dinlendim.', en: 'Had cramps, took it easy.' } },
    { moods: ['tired'], note: { tr: 'Erken yattım.', en: 'Went to bed early.' } },
    { moods: ['sleepy'] },
    { moods: ['calm'], note: { tr: 'Sıcak bir duş iyi geldi.', en: 'A warm shower helped.' } },
  ],
  follicular: [
    { moods: ['happy'], note: { tr: 'Arkadaşlarla kahve içtik.', en: 'Coffee with friends.' } },
    { moods: ['calm'] },
    { moods: ['cheerful', 'happy'], note: { tr: 'Sabah yürüyüşü yaptım.', en: 'Went for a morning walk.' } },
  ],
  ovulation: [
    { moods: ['cheerful'], note: { tr: 'Enerjim yüksekti.', en: 'Lots of energy today.' } },
    { moods: ['happy', 'cheerful'] },
  ],
  luteal: [
    { moods: ['neutral'] },
    { moods: ['calm'], note: { tr: 'Akşam kitap okudum.', en: 'Read a book in the evening.' } },
    { moods: ['tired'], note: { tr: 'İş yoğundu.', en: 'Busy at work.' } },
  ],
  premenstrual: [
    { moods: ['anxious'], note: { tr: 'Biraz gergindim.', en: 'Felt a bit tense.' } },
    { moods: ['irritated'] },
    { moods: ['tired', 'sad'] },
  ],
};

const PHASE_ENERGY: Record<Phase, [number, number]> = {
  period: [1, 2],
  follicular: [3, 4],
  ovulation: [4, 5],
  luteal: [3, 4],
  premenstrual: [2, 3],
};

const MERT_ENTRIES: EntryTpl[] = [
  { moods: ['happy'], note: { tr: 'Spor salonuna gittim.', en: 'Went to the gym.' } },
  { moods: ['neutral'] },
  { moods: ['tired'], note: { tr: 'Uzun bir iş günüydü.', en: 'Long day at work.' } },
  { moods: ['calm'] },
];

const TIMES = ['08:30', '12:45', '19:00', '21:30'];

function phaseOf(day: ISODate, starts: ISODate[], periodDays: Set<ISODate>): Phase {
  if (periodDays.has(day)) return 'period';
  const start = [...starts].reverse().find((s) => s <= day) ?? starts[0];
  const next = starts.find((s) => s > day);
  const cycleDay = diffDays(start, day) + 1;
  const length = next ? diffDays(start, next) : 28;
  const ovulationDay = length - 14;
  if (cycleDay >= ovulationDay - 2 && cycleDay <= ovulationDay + 1) return 'ovulation';
  if (cycleDay < ovulationDay - 2) return 'follicular';
  return length - cycleDay < 3 ? 'premenstrual' : 'luteal';
}

function toLog(day: ISODate, tpl: DayTpl, language: Language, prefix: string): DailyLog | null {
  let log: DailyLog = { symptoms: tpl.symptoms ?? [] };
  if (tpl.pain !== undefined) log.pain = tpl.pain;
  if (tpl.energy !== undefined) log.energy = tpl.energy;
  if (tpl.note) log.note = tpl.note[language];
  tpl.entries.forEach((e, i) => {
    log = upsertEntry(log, {
      id: `${prefix}-${day}-${i}`,
      moods: e.moods,
      time: e.time,
      note: e.note?.[language],
      createdAt: `${day}T${e.time ?? '12:00'}:00.000Z`,
    });
  });
  const empty = !log.moodEntries?.length && log.pain === undefined && log.energy === undefined && !log.note && !log.symptoms.length;
  return empty ? null : log;
}

export const DEMO_IDS = { female: 'demo-elif', male: 'demo-mert' } as const;

export function buildDemoState(language: Language, today: ISODate): AppState {
  const random = rng(42);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];

  // Elif: son başlangıç 11 gün önce; önceki döngüler 28, 27 ve 29 gün.
  const lastStart = addDays(today, -11);
  const starts = [addDays(lastStart, -28 - 27 - 29), addDays(lastStart, -28 - 27), addDays(lastStart, -28), lastStart];
  const lengths = [5, 4, 5, 5];
  const periodList = starts.flatMap((s, i) => periodRange(s, lengths[i])).filter((d) => d <= today);
  const periodSet = new Set(periodList);

  const elifLogs: Record<ISODate, DailyLog> = {};
  const mertLogs: Record<ISODate, DailyLog> = {};

  for (let ago = 80; ago >= 0; ago--) {
    const day = addDays(today, -ago);

    // Elif
    let elifTpl: DayTpl | null = ELIF_STORY[ago] ?? null;
    if (!elifTpl && random() > 0.3) {
      const phase = phaseOf(day, starts, periodSet);
      const count = phase === 'period' || random() < 0.25 ? 2 : 1;
      const used = new Set<number>();
      const entries: EntryTpl[] = [];
      for (let i = 0; i < count; i++) {
        const options = PHASE_ENTRIES[phase];
        let idx = Math.floor(random() * options.length);
        if (used.has(idx)) idx = (idx + 1) % options.length;
        used.add(idx);
        entries.push({ ...options[idx], time: TIMES[i * 2 + (random() < 0.5 ? 0 : 1)] });
      }
      const [lo, hi] = PHASE_ENERGY[phase];
      elifTpl = {
        entries,
        energy: random() < 0.6 ? lo + Math.round(random() * (hi - lo)) : undefined,
        ...(phase === 'period'
          ? { pain: 1 + Math.floor(random() * 2), symptoms: pick([['cramps'], ['cramps', 'fatigue'], ['backPain']]) }
          : {}),
      };
    }
    const elifLog = elifTpl ? toLog(day, elifTpl, language, 'e') : null;
    if (elifLog) elifLogs[day] = elifLog;

    // Mert (son 35 gün)
    if (ago <= 35) {
      let mertTpl: DayTpl | null = MERT_STORY[ago] ?? null;
      if (!mertTpl && random() > 0.45) mertTpl = { entries: [{ ...pick(MERT_ENTRIES), time: pick(TIMES) }] };
      const mertLog = mertTpl ? toLog(day, mertTpl, language, 'm') : null;
      if (mertLog) mertLogs[day] = mertLog;
    }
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
    periodDays: periodList,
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
