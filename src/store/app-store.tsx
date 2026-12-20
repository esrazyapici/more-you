import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { periodRange, predict, snoozeDays } from '@/domain/cycle';
import { buildDemoState } from '@/domain/demo';
import { isEmptyLog, removeEntry, upsertEntry } from '@/domain/mood';
import { addDays, todayISO, type ISODate } from '@/domain/dates';
import {
  defaultReminderState,
  emptyPermissions,
  type AppSettings,
  type AppState,
  type CycleSettings,
  type DailyLog,
  type Gender,
  type Invite,
  type Language,
  type MoodEntry,
  type Profile,
  type ReminderState,
  type SharePermissions,
} from '@/domain/types';
import { translations, type Translation } from '@/i18n/translations';
import { kv } from '@/lib/kv';

const STORAGE_KEY = 'moreyou.state.v1';

function deviceLanguage(): Language {
  const locale = Intl.DateTimeFormat().resolvedOptions().locale?.toLowerCase() ?? '';
  return locale.startsWith('tr') ? 'tr' : 'en';
}

export function initialState(): AppState {
  return {
    version: 1,
    language: null,
    setupDone: false,
    activeProfileId: null,
    profiles: [],
    reminders: {},
    settings: { detailedNotifications: false, notifyHour: 10, moodReminder: false, moodReminderTime: '20:00' },
  };
}

function load(): AppState {
  const saved = kv.getJSON<AppState | null>(STORAGE_KEY, null);
  if (!saved || saved.version !== 1) return initialState();
  return { ...initialState(), ...saved, settings: { ...initialState().settings, ...saved.settings } };
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function inviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function createProfile(name: string, gender: Gender, isOwner: boolean): Profile {
  return { id: newId(), name: name.trim(), gender, isOwner, cycle: null, periodDays: [], logs: {}, invites: [] };
}

type Store = {
  state: AppState;
  t: Translation;
  language: Language;
  profile: Profile | null;
  reminder: ReminderState;
  setLanguage: (l: Language) => void;
  completeSetup: (name: string, gender: Gender) => string;
  finishOnboarding: () => void;
  addProfile: (name: string, gender: Gender) => string;
  updateProfile: (id: string, patch: Partial<Pick<Profile, 'name' | 'gender'>>) => void;
  deleteProfile: (id: string) => void;
  setActiveProfile: (id: string) => void;
  setCycle: (id: string, cycle: CycleSettings | null, lastStart?: ISODate) => void;
  setGoal: (id: string, goal: CycleSettings['goal']) => void;
  togglePeriodDay: (id: string, day: ISODate, on: boolean) => void;
  markPeriodStarted: (id: string, day: ISODate) => void;
  /** Günün diğer kayıtlarını kaydeder; ruh hâli kayıtları korunur. null: o günü tamamen temizler. */
  saveLog: (id: string, day: ISODate, log: DailyLog | null) => void;
  /** Ruh hâli kaydı ekler veya günceller (id verilmezse yeni kayıt). */
  saveMoodEntry: (id: string, day: ISODate, entry: Omit<MoodEntry, 'id' | 'createdAt'> & { id?: string }) => string;
  deleteMoodEntry: (id: string, day: ISODate, entryId: string) => void;
  createInvite: (profileId: string, name: string, permissions: SharePermissions, linkedProfileId?: string) => Invite;
  updateInvite: (profileId: string, inviteId: string, patch: Partial<Pick<Invite, 'permissions' | 'revoked' | 'profileId'>>) => void;
  removeInvite: (profileId: string, inviteId: string) => void;
  updateReminder: (profileId: string, patch: Partial<ReminderState>) => void;
  answerNotYet: (profileId: string) => number;
  updateSettings: (patch: Partial<AppSettings>) => void;
  deleteAll: () => void;
  /** Mevcut verilerin yerine örnek (demo) verileri yükler. */
  loadDemo: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load);

  useEffect(() => {
    kv.setJSON(STORAGE_KEY, state);
  }, [state]);

  const language: Language = state.language ?? deviceLanguage();

  useEffect(() => {
    // Web: doğru <html lang>, Türkçe büyük/küçük harf kuralları ve ekran okuyucular için.
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.lang = language;
  }, [language]);

  const mutateProfile = useCallback((id: string, fn: (p: Profile) => Profile) => {
    setState((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === id ? fn(p) : p)) }));
  }, []);

  const actions = useMemo(() => {
    const setLanguage = (l: Language) => setState((s) => ({ ...s, language: l }));

    const completeSetup = (name: string, gender: Gender) => {
      const profile = createProfile(name, gender, true);
      setState((s) => ({
        ...s,
        profiles: [profile, ...s.profiles.filter((p) => !p.isOwner)],
        activeProfileId: profile.id,
        reminders: { ...s.reminders, [profile.id]: defaultReminderState() },
      }));
      return profile.id;
    };

    const finishOnboarding = () => setState((s) => ({ ...s, setupDone: true }));

    const addProfile = (name: string, gender: Gender) => {
      const profile = createProfile(name, gender, false);
      setState((s) => ({
        ...s,
        profiles: [...s.profiles, profile],
        reminders: { ...s.reminders, [profile.id]: defaultReminderState() },
      }));
      return profile.id;
    };

    const updateProfile = (id: string, patch: Partial<Pick<Profile, 'name' | 'gender'>>) =>
      mutateProfile(id, (p) => ({ ...p, ...patch }));

    const deleteProfile = (id: string) =>
      setState((s) => {
        const profiles = s.profiles
          .filter((p) => p.id !== id)
          .map((p) => ({ ...p, invites: p.invites.map((i) => (i.profileId === id ? { ...i, profileId: undefined } : i)) }));
        const { [id]: _removed, ...reminders } = s.reminders;
        return {
          ...s,
          profiles,
          reminders,
          activeProfileId: s.activeProfileId === id ? (profiles[0]?.id ?? null) : s.activeProfileId,
        };
      });

    const setActiveProfile = (id: string) => setState((s) => ({ ...s, activeProfileId: id }));

    const setCycle = (id: string, cycle: CycleSettings | null, lastStart?: ISODate) =>
      mutateProfile(id, (p) => {
        let periodDays = p.periodDays;
        if (cycle && lastStart && !periodDays.includes(lastStart)) {
          periodDays = [...new Set([...periodDays, ...periodRange(lastStart, cycle.periodLength)])].sort();
        }
        return { ...p, cycle, periodDays };
      });

    const setGoal = (id: string, goal: CycleSettings['goal']) =>
      mutateProfile(id, (p) => (p.cycle ? { ...p, cycle: { ...p.cycle, goal } } : p));

    const togglePeriodDay = (id: string, day: ISODate, on: boolean) =>
      mutateProfile(id, (p) => ({
        ...p,
        periodDays: on ? [...new Set([...p.periodDays, day])].sort() : p.periodDays.filter((d) => d !== day),
      }));

    const markPeriodStarted = (id: string, day: ISODate) => {
      mutateProfile(id, (p) => {
        const length = p.cycle?.periodLength ?? 5;
        const days = periodRange(day, length);
        return { ...p, periodDays: [...new Set([...p.periodDays, ...days])].sort() };
      });
      setState((s) => ({
        ...s,
        reminders: {
          ...s.reminders,
          [id]: { ...(s.reminders[id] ?? defaultReminderState()), snoozedUntil: null, notYetCount: 0, forExpectedStart: null },
        },
      }));
    };

    const saveLog = (id: string, day: ISODate, log: DailyLog | null) =>
      mutateProfile(id, (p) => {
        const logs = { ...p.logs };
        const existing = logs[day];
        const next: DailyLog | null = log
          ? {
              ...log,
              ...(existing?.moodEntries?.length ? { moodEntries: existing.moodEntries } : {}),
              ...(existing?.mood !== undefined ? { mood: existing.mood } : {}),
            }
          : null;
        if (next && !isEmptyLog(next)) logs[day] = next;
        else delete logs[day];
        return { ...p, logs };
      });

    const saveMoodEntry = (id: string, day: ISODate, entry: Omit<MoodEntry, 'id' | 'createdAt'> & { id?: string }) => {
      const entryId = entry.id ?? newId();
      mutateProfile(id, (p) => {
        const previous = p.logs[day]?.moodEntries?.find((e) => e.id === entryId);
        const full: MoodEntry = { ...entry, id: entryId, createdAt: previous?.createdAt ?? new Date().toISOString() };
        return { ...p, logs: { ...p.logs, [day]: upsertEntry(p.logs[day], full) } };
      });
      return entryId;
    };

    const deleteMoodEntry = (id: string, day: ISODate, entryId: string) =>
      mutateProfile(id, (p) => {
        const logs = { ...p.logs };
        const next = removeEntry(logs[day], entryId);
        if (next) logs[day] = next;
        else delete logs[day];
        return { ...p, logs };
      });

    const createInvite = (profileId: string, name: string, permissions: SharePermissions, linkedProfileId?: string) => {
      const invite: Invite = {
        id: newId(),
        name: name.trim(),
        code: inviteCode(),
        createdAt: new Date().toISOString(),
        permissions: { ...emptyPermissions(), ...permissions },
        revoked: false,
        ...(linkedProfileId ? { profileId: linkedProfileId } : {}),
      };
      mutateProfile(profileId, (p) => ({ ...p, invites: [...p.invites, invite] }));
      return invite;
    };

    const updateInvite = (profileId: string, inviteId: string, patch: Partial<Pick<Invite, 'permissions' | 'revoked' | 'profileId'>>) =>
      mutateProfile(profileId, (p) => ({
        ...p,
        invites: p.invites.map((i) => (i.id === inviteId ? { ...i, ...patch } : i)),
      }));

    const removeInvite = (profileId: string, inviteId: string) =>
      mutateProfile(profileId, (p) => ({ ...p, invites: p.invites.filter((i) => i.id !== inviteId) }));

    const updateReminder = (profileId: string, patch: Partial<ReminderState>) =>
      setState((s) => ({
        ...s,
        reminders: { ...s.reminders, [profileId]: { ...(s.reminders[profileId] ?? defaultReminderState()), ...patch } },
      }));

    const answerNotYet = (profileId: string) => {
      let days = 3;
      setState((s) => {
        const profile = s.profiles.find((p) => p.id === profileId);
        const today = todayISO();
        const expected = profile ? (predict(profile, today)?.nextStart ?? null) : null;
        const current = s.reminders[profileId] ?? defaultReminderState();
        const count = current.forExpectedStart === expected ? current.notYetCount : 0;
        days = snoozeDays(count);
        return {
          ...s,
          reminders: {
            ...s.reminders,
            [profileId]: {
              ...current,
              forExpectedStart: expected,
              notYetCount: count + 1,
              snoozedUntil: addDays(today, days),
            },
          },
        };
      });
      return days;
    };

    const updateSettings = (patch: Partial<AppSettings>) =>
      setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

    const loadDemo = () => setState((s) => buildDemoState(s.language ?? deviceLanguage(), todayISO()));

    const deleteAll = () => {
      kv.remove(STORAGE_KEY);
      setState(initialState());
    };

    return {
      setLanguage,
      completeSetup,
      finishOnboarding,
      addProfile,
      updateProfile,
      deleteProfile,
      setActiveProfile,
      setCycle,
      setGoal,
      togglePeriodDay,
      markPeriodStarted,
      saveLog,
      saveMoodEntry,
      deleteMoodEntry,
      createInvite,
      updateInvite,
      removeInvite,
      updateReminder,
      answerNotYet,
      updateSettings,
      deleteAll,
      loadDemo,
    };
  }, [mutateProfile]);

  const profile = state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0] ?? null;
  const reminder = (profile && state.reminders[profile.id]) || defaultReminderState();

  const value = useMemo<Store>(
    () => ({ state, t: translations[language], language, profile, reminder, ...actions }),
    [state, language, profile, reminder, actions],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside AppStoreProvider');
  return ctx;
}
