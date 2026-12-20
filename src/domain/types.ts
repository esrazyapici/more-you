import type { ISODate } from './dates';

export type Language = 'tr' | 'en';
export type Gender = 'female' | 'male';
export type PregnancyGoal = 'trying' | 'avoiding' | 'unsure';

export type CycleSettings = {
  /** Ortalama döngü süresi (gün). */
  cycleLength: number;
  /** Ortalama regl süresi (gün). */
  periodLength: number;
  goal: PregnancyGoal | null;
};

/** Gün içindeki tek bir ruh hâli kaydı: bir veya birden fazla emoji, isteğe bağlı saat ve not. */
export type MoodEntry = {
  id: string;
  moods: MoodKey[];
  /** 'SS:DD' (24 saat). İsteğe bağlı. */
  time?: string;
  note?: string;
  createdAt: string;
};

export type MoodKey =
  | 'happy'
  | 'cheerful'
  | 'calm'
  | 'neutral'
  | 'sad'
  | 'anxious'
  | 'tired'
  | 'sleepy'
  | 'inPain'
  | 'irritated';

export type DailyLog = {
  /** Gün içindeki ruh hâli kayıtları (birden fazla olabilir). */
  moodEntries?: MoodEntry[];
  /** Eski sürümden kalan 1-5 ölçeği; yeni kayıtlarda kullanılmaz. */
  mood?: number; // 1-5
  energy?: number; // 1-5
  pain?: number; // 0-3
  symptoms: string[];
  note?: string;
};

export type ShareKey =
  | 'periodDates'
  | 'predictions'
  | 'fertileWindow'
  | 'supportReminders'
  | 'mood'
  | 'pain'
  | 'symptoms'
  | 'notes';

export type SharePermissions = Record<ShareKey, boolean>;

export type Invite = {
  id: string;
  name: string;
  code: string;
  createdAt: string;
  permissions: SharePermissions;
  revoked: boolean;
  /** Davet edilen kişi bu cihazda ayrı bir profil olarak varsa o profilin id'si (isteğe bağlı). */
  profileId?: string;
};

export type Profile = {
  id: string;
  name: string;
  gender: Gender;
  /** Bu cihazın sahibi olan profil. */
  isOwner: boolean;
  /** Döngü takibi yalnızca kullanıcı açarsa vardır. */
  cycle: CycleSettings | null;
  periodDays: ISODate[];
  logs: Record<ISODate, DailyLog>;
  invites: Invite[];
};

export type ReminderState = {
  /** Beklenen regl tarihinden sonra kayıt hatırlatması. */
  lateReminders: boolean;
  /** "Henüz başlamadı" sonrası bu tarihe kadar sus. */
  snoozedUntil: ISODate | null;
  /** Kaç kez "Henüz başlamadı" denildi (aynı beklenen dönem için). */
  notYetCount: number;
  /** Hangi beklenen başlangıç için geçerli (değişince sıfırlanır). */
  forExpectedStart: ISODate | null;
  /** Tahmini doğurganlık aralığı bildirimi (varsayılan kapalı). */
  fertileReminders: boolean;
};

export type AppSettings = {
  /** Kilit ekranında ayrıntı göster (varsayılan kapalı: yalnızca genel metin). */
  detailedNotifications: boolean;
  notifyHour: number;
  /** Günlük "Bugün nasıl hissediyorsun?" hatırlatması (varsayılan kapalı). */
  moodReminder: boolean;
  /** Hatırlatma saati, 'SS:DD'. */
  moodReminderTime: string;
};

export type AppState = {
  version: 1;
  language: Language | null;
  setupDone: boolean;
  activeProfileId: string | null;
  profiles: Profile[];
  reminders: Record<string, ReminderState>;
  settings: AppSettings;
};

export const SYMPTOMS = [
  'cramps',
  'headache',
  'bloating',
  'backPain',
  'tenderBreasts',
  'acne',
  'nausea',
  'cravings',
  'fatigue',
  'insomnia',
] as const;

export const SHARE_KEYS: ShareKey[] = [
  'periodDates',
  'predictions',
  'fertileWindow',
  'supportReminders',
  'mood',
  'pain',
  'symptoms',
  'notes',
];

/** Ruh hâli, ağrı, belirtiler ve notlar: açıkça izin verilmedikçe paylaşılmaz. */
export const SENSITIVE_SHARE_KEYS: ShareKey[] = ['mood', 'pain', 'symptoms', 'notes'];

export function emptyPermissions(): SharePermissions {
  return {
    periodDates: false,
    predictions: false,
    fertileWindow: false,
    supportReminders: false,
    mood: false,
    pain: false,
    symptoms: false,
    notes: false,
  };
}

export function defaultReminderState(): ReminderState {
  return {
    lateReminders: true,
    snoozedUntil: null,
    notYetCount: 0,
    forExpectedStart: null,
    fertileReminders: false,
  };
}
