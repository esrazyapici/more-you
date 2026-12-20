import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { MoodEntryRow } from '@/components/mood';
import { SharedDayCard } from '@/components/partner-card';
import { Button, Card, Chip, Divider, Field, Row, Screen, Small, SwitchRow } from '@/components/ui';
import { colors, space, type } from '@/constants/theme';
import { isValidISO, todayISO } from '@/domain/dates';
import { sharesFor } from '@/domain/partner';
import { SYMPTOMS, type DailyLog } from '@/domain/types';
import { format, formatDate } from '@/i18n/translations';
import { confirmAction } from '@/lib/dialog';
import { useStore } from '@/store/app-store';

export default function DayScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const date = params.date && isValidISO(params.date) ? params.date : todayISO();
  const { t, state, profile, saveLog, togglePeriodDay, deleteMoodEntry } = useStore();

  const existing = profile?.logs[date];
  const [energy, setEnergy] = useState<number | undefined>(existing?.energy);
  const [pain, setPain] = useState<number | undefined>(existing?.pain);
  const [symptoms, setSymptoms] = useState<string[]>(existing?.symptoms ?? []);
  const [note, setNote] = useState(existing?.note ?? '');
  const [period, setPeriod] = useState(profile?.periodDays.includes(date) ?? false);

  if (!profile) return null;

  const entries = existing?.moodEntries ?? [];
  const toggle = <T,>(current: T | undefined, value: T) => (current === value ? undefined : value);

  const save = () => {
    const log: DailyLog = { symptoms };
    if (energy !== undefined) log.energy = energy;
    if (pain !== undefined) log.pain = pain;
    if (note.trim()) log.note = note.trim();
    // Ruh hâli kayıtları store tarafından korunur; boş gün kaydedilmez.
    saveLog(profile.id, date, log);
    if (period !== profile.periodDays.includes(date)) togglePeriodDay(profile.id, date, period);
    router.back();
  };

  const clearDay = () =>
    confirmAction({
      title: t.log.clear,
      message: t.mood.clearConfirm,
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        saveLog(profile.id, date, null);
        if (profile.periodDays.includes(date)) togglePeriodDay(profile.id, date, false);
        router.back();
      },
    });

  return (
    <Screen footer={<Button label={t.common.save} onPress={save} />}>
      <Stack.Screen options={{ title: formatDate(date, t, { day: 'numeric', month: 'long', weekday: 'long' }) }} />

      {sharesFor(state, profile.id).map(({ owner, invite }) => (
        <SharedDayCard key={invite.id} owner={owner} invite={invite} t={t} date={date} today={todayISO()} />
      ))}

      {/* Ruh hâli kayıtları */}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={type.heading}>{t.mood.entriesTitle}</Text>
          {entries.length ? <Small>{format(t.mood.entriesCount, { n: entries.length })}</Small> : null}
        </View>
        {entries.length === 0 ? (
          <Small style={{ paddingVertical: space.sm }}>{t.mood.noEntries}</Small>
        ) : (
          entries.map((e, i) => (
            <View key={e.id}>
              {i > 0 ? <Divider /> : null}
              <MoodEntryRow
                entry={e}
                t={t}
                onPress={() => router.push({ pathname: '/mood', params: { date, entryId: e.id } })}
                onDelete={() =>
                  confirmAction({
                    title: t.mood.delete,
                    message: t.mood.deleteConfirm,
                    confirmLabel: t.common.delete,
                    cancelLabel: t.common.cancel,
                    destructive: true,
                    onConfirm: () => deleteMoodEntry(profile.id, date, e.id),
                  })
                }
              />
            </View>
          ))
        )}
        <Button
          label={t.mood.addEntry}
          variant="secondary"
          icon={{ ios: 'plus', android: 'add', web: 'add' }}
          onPress={() => router.push({ pathname: '/mood', params: { date } })}
        />
        <Small style={{ textAlign: 'center' }}>{t.mood.instant}</Small>
      </Card>

      {/* Diğer kayıtlar */}
      <Card style={{ gap: space.md }}>
        <View style={{ gap: 2 }}>
          <Text style={type.heading}>{t.mood.otherTitle}</Text>
          <Small>{t.mood.otherHint}</Small>
        </View>
        <SwitchRow label={t.log.period} value={period} onChange={setPeriod} />
        <Divider />

        <Text style={type.small}>{t.log.energy}</Text>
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

        <Text style={type.small}>{t.log.pain}</Text>
        <Row>
          {t.log.pains.map((label, i) => (
            <Chip key={label} label={label} color={colors.period} selected={pain === i} onPress={() => setPain(toggle(pain, i))} />
          ))}
        </Row>

        <Text style={type.small}>{t.log.symptoms}</Text>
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
      </Card>

      <Card muted>
        <Small>{t.mood.private}</Small>
      </Card>

      {existing || profile.periodDays.includes(date) ? <Button label={t.log.clear} variant="ghost" onPress={clearDay} /> : null}
    </Screen>
  );
}
