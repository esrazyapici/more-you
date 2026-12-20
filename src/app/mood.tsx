import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MoodPicker } from '@/components/mood';
import { Button, Card, Field, Screen, Small, SwitchRow } from '@/components/ui';
import { colors, radius, space, type } from '@/constants/theme';
import { isValidISO, todayISO } from '@/domain/dates';
import { MOODS, nowTime } from '@/domain/mood';
import type { MoodKey } from '@/domain/types';
import { formatDate, formatTime } from '@/i18n/translations';
import { confirmAction } from '@/lib/dialog';
import { useStore } from '@/store/app-store';

const MOOD_KEYS = new Set<string>(MOODS.map((m) => m.key));

export default function MoodEntryScreen() {
  const params = useLocalSearchParams<{ date?: string; entryId?: string; moods?: string }>();
  const today = todayISO();
  const date = params.date && isValidISO(params.date) ? params.date : today;
  const { t, profile, saveMoodEntry, deleteMoodEntry } = useStore();
  const entry = profile?.logs[date]?.moodEntries?.find((e) => e.id === params.entryId);

  const [selected, setSelected] = useState<MoodKey[]>(
    () => entry?.moods ?? ((params.moods ?? '').split(',').filter((k) => MOOD_KEYS.has(k)) as MoodKey[]),
  );
  const [hasTime, setHasTime] = useState(entry ? !!entry.time : date === today);
  const [time, setTime] = useState(entry?.time ?? (date === today ? nowTime() : '12:00'));
  const [note, setNote] = useState(entry?.note ?? '');
  const [touched, setTouched] = useState(false);

  if (!profile) return null;

  const [h, m] = time.split(':').map(Number);
  const setHM = (hh: number, mm: number) =>
    setTime(`${String((hh + 24) % 24).padStart(2, '0')}:${String((mm + 60) % 60).padStart(2, '0')}`);

  const save = () => {
    setTouched(true);
    if (!selected.length) return;
    saveMoodEntry(profile.id, date, {
      id: entry?.id,
      moods: selected,
      time: hasTime ? time : undefined,
      note: note.trim() || undefined,
    });
    router.back();
  };

  const remove = () =>
    entry &&
    confirmAction({
      title: t.mood.delete,
      message: t.mood.deleteConfirm,
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        deleteMoodEntry(profile.id, date, entry.id);
        router.back();
      },
    });

  return (
    <Screen footer={<Button label={t.common.save} onPress={save} disabled={touched && !selected.length} />}>
      <Stack.Screen options={{ title: entry ? t.mood.editTitle : t.mood.newTitle }} />
      <Text style={[type.small, { textTransform: 'capitalize' }]}>
        {formatDate(date, t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      </Text>

      <Card style={{ gap: space.md }}>
        <View style={{ gap: 2 }}>
          <Text style={type.heading}>{t.mood.pick}</Text>
          <Small>{t.mood.pickHint}</Small>
        </View>
        <MoodPicker
          selected={selected}
          onToggle={(k) => setSelected((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]))}
          t={t}
        />
        {touched && !selected.length ? <Small style={{ color: '#A2453A' }}>{t.mood.pickRequired}</Small> : null}
      </Card>

      <Card>
        <SwitchRow label={t.mood.addTime} hint={t.mood.timeHint} value={hasTime} onChange={setHasTime} />
        {hasTime ? (
          <View style={{ gap: space.md, alignItems: 'center', paddingTop: space.xs }}>
            <Text style={styles.bigTime} accessibilityLiveRegion="polite">
              {formatTime(time, t)}
            </Text>
            <View style={styles.timeRow}>
              <TimeStepper label={t.mood.hour} onMinus={() => setHM(h - 1, m)} onPlus={() => setHM(h + 1, m)} />
              <TimeStepper
                label={t.mood.minute}
                onMinus={() => (m < 5 ? setHM(h - 1, 55) : setHM(h, Math.ceil(m / 5) * 5 - 5))}
                onPlus={() => (m >= 55 ? setHM(h + 1, 0) : setHM(h, Math.floor(m / 5) * 5 + 5))}
              />
            </View>
            {date === today ? (
              <Pressable accessibilityRole="button" onPress={() => setTime(nowTime())} hitSlop={8}>
                <Text style={{ color: colors.primary, fontWeight: '600' }}>{t.mood.now}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Card>

      <Field
        label={t.mood.note}
        placeholder={t.mood.notePlaceholder}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={280}
        hint={`${note.length}/280`}
      />

      <Card muted>
        <Small>{t.mood.private}</Small>
      </Card>

      {entry ? <Button label={t.mood.delete} variant="danger" onPress={remove} /> : null}
    </Screen>
  );
}

function TimeStepper({ label, onMinus, onPlus }: { label: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} −`} onPress={onMinus} style={styles.stepBtn}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={[type.small, { minWidth: 46, textAlign: 'center' }]}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} +`} onPress={onPlus} style={styles.stepBtn}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bigTime: { fontSize: 40, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  timeRow: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', justifyContent: 'center' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.cardMuted,
    borderRadius: radius.pill,
    padding: 4,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontSize: 22, lineHeight: 24, color: colors.text },
});
