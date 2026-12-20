import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, EstimateBadge, Icon, Screen, Small, Title } from '@/components/ui';
import { colors, radius, space, type } from '@/constants/theme';
import { upcomingPeriods } from '@/domain/cycle';
import { addDays, toISO, todayISO, type ISODate } from '@/domain/dates';
import { format, formatDate } from '@/i18n/translations';
import { useStore } from '@/store/app-store';

type Cell = { iso: ISODate; inMonth: boolean };

function monthGrid(year: number, month: number, weekStartsOn: 0 | 1): Cell[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const start = addDays(toISO(first), -offset);
  const cells: Cell[] = [];
  for (let i = 0; i < 42; i++) {
    const iso = addDays(start, i);
    cells.push({ iso, inMonth: Number(iso.slice(5, 7)) === month + 1 });
  }
  // Son satır tamamen sonraki aya aitse kaldır.
  return cells.slice(35).every((c) => !c.inMonth) ? cells.slice(0, 35) : cells;
}

export default function Calendar() {
  const { t, language, profile } = useStore();
  const today = todayISO();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const weekStartsOn = language === 'tr' ? 1 : 0;

  const marks = useMemo(() => {
    const period = new Set(profile?.periodDays ?? []);
    const predicted = new Set<ISODate>();
    const fertile = new Set<ISODate>();
    const upcoming = profile ? upcomingPeriods(profile, today, 6) : [];
    for (const u of upcoming) {
      u.days.forEach((d) => predicted.add(d));
      for (let d = u.fertileStart; d <= u.fertileEnd; d = addDays(d, 1)) fertile.add(d);
    }
    return { period, predicted, fertile, upcoming };
  }, [profile, today]);

  if (!profile) return null;

  const cells = monthGrid(cursor.y, cursor.m, weekStartsOn);
  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString(t.locale, { month: 'long', year: 'numeric' });
  const weekdays = cells.slice(0, 7).map((c) => formatDate(c.iso, t, { weekday: 'short' }));
  const shift = (delta: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <Screen safeTop>
      <Title subtitle={t.calendar.tapHint}>{t.calendar.title}</Title>

      <Card style={{ paddingHorizontal: space.sm }}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.calendar.prev} onPress={() => shift(-1)} style={styles.nav}>
            <Icon name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }} color={colors.primary} />
          </Pressable>
          <Text style={[type.heading, { textTransform: 'capitalize' }]}>{monthLabel}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t.calendar.next} onPress={() => shift(1)} style={styles.nav}>
            <Icon name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.grid}>
          {weekdays.map((w, i) => (
            <Text key={i} style={styles.weekday}>
              {w}
            </Text>
          ))}
          {cells.map((c) => {
            const isPeriod = marks.period.has(c.iso);
            const isPredicted = !isPeriod && marks.predicted.has(c.iso);
            const isFertile = !isPeriod && !isPredicted && marks.fertile.has(c.iso);
            const hasLog = !!profile.logs[c.iso];
            const isToday = c.iso === today;
            const labelParts = [formatDate(c.iso, t, { day: 'numeric', month: 'long', weekday: 'long' })];
            if (isPeriod) labelParts.push(t.calendar.legendPeriod);
            if (isPredicted) labelParts.push(t.calendar.legendPredicted);
            if (isFertile) labelParts.push(t.calendar.legendFertile);
            if (hasLog) labelParts.push(t.calendar.legendLogged);
            return (
              <Pressable
                key={c.iso}
                accessibilityRole="button"
                accessibilityLabel={labelParts.join(', ')}
                onPress={() => router.push({ pathname: '/log', params: { date: c.iso } })}
                style={styles.cellWrap}>
                <View
                  style={[
                    styles.cell,
                    isPeriod && { backgroundColor: colors.period },
                    isPredicted && styles.predicted,
                    isFertile && { backgroundColor: '#E3EDE3' },
                    isToday && styles.today,
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      !c.inMonth && { color: '#C9BBB4' },
                      isPeriod && { color: colors.white, fontWeight: '600' },
                    ]}>
                    {Number(c.iso.slice(8))}
                  </Text>
                  {hasLog ? <View style={[styles.dot, isPeriod && { backgroundColor: colors.white }]} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.legend}>
          <Legend swatch={{ backgroundColor: colors.period }} label={t.calendar.legendPeriod} />
          <Legend swatch={styles.predicted} label={t.calendar.legendPredicted} />
          <Legend swatch={{ backgroundColor: '#E3EDE3' }} label={t.calendar.legendFertile} />
          <Legend swatch={{ backgroundColor: 'transparent' }} dot label={t.calendar.legendLogged} />
        </View>
      </Card>

      {profile.cycle ? (
        <Card>
          <Text style={type.heading}>{t.calendar.upcoming}</Text>
          <EstimateBadge label={t.common.estimate} />
          {marks.upcoming.slice(0, 3).map((u) => (
            <View key={u.start} style={{ gap: 2, paddingVertical: 4 }}>
              <Text style={type.body}>{format(t.calendar.periodOn, { date: formatDate(u.start, t, { day: 'numeric', month: 'long', year: 'numeric' }) })}</Text>
              <Small>
                {format(t.calendar.fertileRange, { from: formatDate(u.fertileStart, t), to: formatDate(u.fertileEnd, t) })}
              </Small>
            </View>
          ))}
          <Small>{t.today.disclaimer}</Small>
        </Card>
      ) : (
        <Card muted>
          <Small>{t.calendar.noCycle}</Small>
        </Card>
      )}
    </Screen>
  );
}

function Legend({ swatch, label, dot }: { swatch: object; label: string; dot?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={[{ width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, swatch]}>
        {dot ? <View style={styles.dot} /> : null}
      </View>
      <Text style={type.tiny}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xs },
  nav: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 12, color: colors.textSoft, paddingVertical: 6 },
  cellWrap: { width: `${100 / 7}%`, aspectRatio: 1, padding: 3 },
  cell: { flex: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  predicted: { borderWidth: 1.5, borderColor: colors.period, borderStyle: 'dashed', backgroundColor: colors.periodSoft },
  today: { borderWidth: 2, borderColor: colors.text, borderStyle: 'solid' },
  dayText: { fontSize: 15, color: colors.text },
  dot: { position: 'absolute', bottom: 5, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.sage },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, paddingHorizontal: space.sm, paddingTop: space.sm },
});
