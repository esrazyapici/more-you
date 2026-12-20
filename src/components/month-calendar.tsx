import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { colors, radius, space, type } from '@/constants/theme';
import { addDays, toISO, type ISODate } from '@/domain/dates';
import { calendarMarks, dayKind, ALL_MARKS, type MarkVisibility } from '@/domain/marks';
import { dayMoods, MOOD_EMOJI } from '@/domain/mood';
import type { Language, Profile } from '@/domain/types';
import { format, formatDate, type Translation } from '@/i18n/translations';

type Cell = { iso: ISODate; inMonth: boolean };

export function monthGrid(year: number, month: number, weekStartsOn: 0 | 1): Cell[] {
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

const FERTILE_BG = '#E6EFE5';

/**
 * Ay görünümü. Gerçek kayıtlar dolu, tahminler kesik çizgili gösterilir.
 * Kayıt olmayan günler boş kalır; hiçbir anlam yüklenmez.
 */
export function MonthCalendar({
  profile,
  today,
  language,
  t,
  onPressDay,
  source,
}: {
  /** Takvimi görüntüleyen profil (kayıt noktaları bu profile aittir). */
  profile: Profile;
  /** Döngü işaretleri başka bir profilin paylaşımından geliyorsa: kaynak, izinler ve ad. */
  source?: { profile: Profile; show: MarkVisibility; name: string };
  today: ISODate;
  language: Language;
  t: Translation;
  onPressDay: (iso: ISODate) => void;
}) {
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const weekStartsOn = language === 'tr' ? 1 : 0;
  const isCurrentMonth = cursor.y === Number(today.slice(0, 4)) && cursor.m === Number(today.slice(5, 7)) - 1;

  const show = source?.show ?? ALL_MARKS;
  const marks = useMemo(
    () => calendarMarks(source?.profile ?? profile, today, source?.show ?? ALL_MARKS),
    [profile, source, today],
  );
  /** Paylaşılan işaretlerde etikete kişinin adı eklenir. */
  const label = (text: string) => (source ? format(t.calendar.sharedLabel, { name: source.name, label: text }) : text);

  const cells = monthGrid(cursor.y, cursor.m, weekStartsOn);
  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString(t.locale, { month: 'long', year: 'numeric' });
  const weekdays = cells.slice(0, 7).map((c) => formatDate(c.iso, t, { weekday: 'short' }));
  const shift = (delta: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.calendar.prev} onPress={() => shift(-1)} style={styles.nav}>
          <Icon name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }} color={colors.primary} size={20} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Text style={[type.heading, styles.month]} accessibilityRole="header">
            {monthLabel}
          </Text>
          {!isCurrentMonth ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setCursor({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 })}
              hitSlop={8}>
              <Text style={styles.todayLink}>{t.calendar.legendToday}</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t.calendar.next} onPress={() => shift(1)} style={styles.nav}>
          <Icon name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} color={colors.primary} size={20} />
        </Pressable>
      </View>

      <View style={styles.grid}>
        {weekdays.map((w, i) => (
          <Text key={i} style={styles.weekday}>
            {w}
          </Text>
        ))}
        {cells.map((c) => {
          const kind = dayKind(marks, c.iso);
          const isPeriod = kind === 'period';
          const isPredicted = kind === 'predicted';
          const isPeak = kind === 'peak';
          const isFertile = kind === 'fertile';
          const log = profile.logs[c.iso];
          const moods = dayMoods(log);
          const hasLog = !!log;
          const isToday = c.iso === today;
          const labelParts = [formatDate(c.iso, t, { day: 'numeric', month: 'long', weekday: 'long' })];
          if (isToday) labelParts.push(t.calendar.legendToday);
          if (isPeriod) labelParts.push(label(t.calendar.legendPeriod));
          if (isPredicted) labelParts.push(label(t.calendar.legendPredicted));
          if (isPeak) labelParts.push(label(t.calendar.legendPeak));
          if (isFertile) labelParts.push(label(t.calendar.legendFertile));
          if (moods.length) labelParts.push(moods.map((m) => t.mood.names[m]).join(', '));
          else if (hasLog) labelParts.push(t.calendar.legendLogged);
          return (
            <View key={c.iso} style={styles.cellWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={labelParts.join(', ')}
                onPress={() => onPressDay(c.iso)}
                style={({ pressed }) => [
                  styles.cell,
                  !c.inMonth && { opacity: 0.38 },
                  isPeriod && { backgroundColor: colors.period, borderColor: colors.period },
                  isPredicted && styles.predicted,
                  isFertile && styles.fertile,
                  isPeak && styles.peak,
                  pressed && { transform: [{ scale: 0.94 }] },
                ]}>
                <View style={[styles.num, isToday && { backgroundColor: isPeriod ? colors.white : colors.text }]}>
                  <Text
                    style={[
                      styles.dayText,
                      isPeriod && { color: colors.white, fontWeight: '700' },
                      isToday && { color: isPeriod ? colors.period : colors.white, fontWeight: '700' },
                    ]}>
                    {Number(c.iso.slice(8))}
                  </Text>
                </View>
                {hasLog ? <View style={[styles.dot, isPeriod && { backgroundColor: colors.white }]} /> : null}
              </Pressable>
            </View>
          );
        })}
      </View>

      {source ? <Text style={[type.small, { color: colors.text }]}>{format(t.calendar.sharedCaption, { name: source.name })}</Text> : null}
      <View style={styles.legend}>
        {show.periodDates ? (
          <Legend swatch={{ backgroundColor: colors.period, borderColor: colors.period }} label={label(t.calendar.legendPeriod)} />
        ) : null}
        {show.predictions ? <Legend swatch={styles.predicted} label={label(t.calendar.legendPredicted)} /> : null}
        {show.fertileWindow ? <Legend swatch={styles.fertile} label={label(t.calendar.legendFertile)} /> : null}
        {show.fertileWindow ? <Legend swatch={styles.peak} label={label(t.calendar.legendPeak)} /> : null}
        <Legend
          swatch={{ borderColor: colors.border, backgroundColor: colors.card }}
          dot
          label={t.calendar.legendLogged}
        />
      </View>
      <Text style={type.tiny}>{t.calendar.legendNote}</Text>
      <Text style={type.tiny}>{t.calendar.emptyNote}</Text>
    </View>
  );
}

/** Takvim işaretinin küçük bir özeti: o günün emojileri (gün ekranında kullanılır). */
export function moodEmojis(profile: Profile, iso: ISODate): string {
  return dayMoods(profile.logs[iso])
    .map((m) => MOOD_EMOJI[m])
    .join(' ');
}

function Legend({ swatch, label, dot }: { swatch: object; label: string; dot?: boolean }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, swatch]}>{dot ? <View style={[styles.dot, { bottom: 3 }]} /> : null}</View>
      <Text style={[type.tiny, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  month: { textTransform: 'capitalize' },
  todayLink: { fontSize: 13, fontWeight: '600', color: colors.primary },
  nav: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.cardMuted,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 },
  weekday: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSoft,
    paddingVertical: 6,
    textTransform: 'capitalize',
  },
  cellWrap: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2 },
  cell: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.cardMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  predicted: { borderColor: colors.period, borderStyle: 'dashed', backgroundColor: colors.periodSoft },
  fertile: { borderColor: colors.fertile, borderStyle: 'dashed', backgroundColor: FERTILE_BG },
  peak: { borderColor: colors.sage, borderStyle: 'dashed', backgroundColor: '#C9DCC8' },
  num: { minWidth: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dayText: { fontSize: 15, color: colors.text, fontVariant: ['tabular-nums'] },
  dot: { position: 'absolute', bottom: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.sage },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.sm, paddingTop: space.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 18, height: 18, borderRadius: 6, borderWidth: 1.5, alignItems: 'center' },
});
