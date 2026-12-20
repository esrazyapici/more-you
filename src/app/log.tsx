import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Chip, Field, Row, Screen, SectionTitle, Small, SwitchRow } from '@/components/ui';
import { colors } from '@/constants/theme';
import { isValidISO, todayISO } from '@/domain/dates';
import { SYMPTOMS, type DailyLog } from '@/domain/types';
import { formatDate } from '@/i18n/translations';
import { useStore } from '@/store/app-store';

export default function LogScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const date = params.date && isValidISO(params.date) ? params.date : todayISO();
  const { t, profile, saveLog, togglePeriodDay } = useStore();

  const existing = profile?.logs[date];
  const [mood, setMood] = useState<number | undefined>(existing?.mood);
  const [energy, setEnergy] = useState<number | undefined>(existing?.energy);
  const [pain, setPain] = useState<number | undefined>(existing?.pain);
  const [symptoms, setSymptoms] = useState<string[]>(existing?.symptoms ?? []);
  const [note, setNote] = useState(existing?.note ?? '');
  const [period, setPeriod] = useState(profile?.periodDays.includes(date) ?? false);

  if (!profile) return null;

  const toggle = <T,>(current: T | undefined, value: T) => (current === value ? undefined : value);

  const save = () => {
    const log: DailyLog = { symptoms };
    if (mood !== undefined) log.mood = mood;
    if (energy !== undefined) log.energy = energy;
    if (pain !== undefined) log.pain = pain;
    if (note.trim()) log.note = note.trim();
    const empty = log.mood === undefined && log.energy === undefined && log.pain === undefined && !symptoms.length && !log.note;
    saveLog(profile.id, date, empty ? null : log);
    if (period !== profile.periodDays.includes(date)) togglePeriodDay(profile.id, date, period);
    router.back();
  };

  const clear = () => {
    saveLog(profile.id, date, null);
    if (profile.periodDays.includes(date)) togglePeriodDay(profile.id, date, false);
    router.back();
  };

  return (
    <Screen footer={<Button label={t.common.save} onPress={save} />}>
      <Stack.Screen options={{ title: formatDate(date, t, { day: 'numeric', month: 'long', weekday: 'long' }) }} />

      <Card>
        <SwitchRow label={t.log.period} value={period} onChange={setPeriod} />
      </Card>

      <SectionTitle>{t.log.mood}</SectionTitle>
      <Row>
        {t.log.moods.map((label, i) => (
          <Chip key={label} label={label} selected={mood === i + 1} onPress={() => setMood(toggle(mood, i + 1))} />
        ))}
      </Row>

      <SectionTitle>{t.log.energy}</SectionTitle>
      <Row>
        {t.log.energies.map((label, i) => (
          <Chip
            key={label}
            label={label}
            color={colors.sage}
            selected={energy === i + 1}
            onPress={() => setEnergy(toggle(energy, i + 1))}
          />
        ))}
      </Row>

      <SectionTitle>{t.log.pain}</SectionTitle>
      <Row>
        {t.log.pains.map((label, i) => (
          <Chip key={label} label={label} color={colors.period} selected={pain === i} onPress={() => setPain(toggle(pain, i))} />
        ))}
      </Row>

      <SectionTitle>{t.log.symptoms}</SectionTitle>
      <Row>
        {SYMPTOMS.map((s) => (
          <Chip
            key={s}
            label={t.log.symptomNames[s]}
            color={colors.textSoft}
            selected={symptoms.includes(s)}
            onPress={() => setSymptoms((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))}
          />
        ))}
      </Row>

      <Field
        label={t.log.note}
        placeholder={t.log.notePlaceholder}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={1000}
      />

      <Card muted>
        <Small>{t.log.private}</Small>
      </Card>

      {existing || profile.periodDays.includes(date) ? <Button label={t.log.clear} variant="ghost" onPress={clear} /> : null}
    </Screen>
  );
}
