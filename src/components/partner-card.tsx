import { Text, View } from 'react-native';

import { Body, Card, Divider, EstimateBadge, Small } from '@/components/ui';
import { colors, space, type } from '@/constants/theme';
import { lastPeriodStart, predict } from '@/domain/cycle';
import { addDays, diffDays, type ISODate } from '@/domain/dates';
import { calendarMarks, dayKind } from '@/domain/marks';
import { MOOD_EMOJI } from '@/domain/mood';
import type { Invite, Profile } from '@/domain/types';
import { format, formatDate, formatTime, type Translation } from '@/i18n/translations';

/**
 * Başka bir profilin bu profille paylaştıkları. Yalnızca izin verilen alanlar okunur;
 * notlar yalnızca "Özel notlar" izni açıksa gösterilir. Ağrı ve belirtiler bu kartta gösterilmez.
 */
export function PartnerCard({ owner, invite, t, today }: { owner: Profile; invite: Invite; t: Translation; today: ISODate }) {
  const perms = invite.permissions;
  const p = predict(owner, today);
  const name = owner.name;
  const lines: string[] = [];

  if (perms.periodDates) {
    if (owner.periodDays.includes(today)) lines.push(format(t.partner.periodNow, { name }));
    const last = lastPeriodStart(owner, today);
    if (last) lines.push(format(t.partner.lastStart, { date: formatDate(last, t) }));
  }
  if (perms.predictions && p) {
    const until = diffDays(today, p.nextStart);
    lines.push(
      until > 0
        ? format(t.partner.nextPeriod, { n: until, date: formatDate(p.nextStart, t) })
        : until === 0
          ? t.partner.nextPeriodToday
          : format(t.partner.nextPeriodPassed, { date: formatDate(p.nextStart, t) }),
    );
  }
  if (perms.fertileWindow && p) {
    lines.push(format(t.partner.fertile, { from: formatDate(p.fertileStart, t), to: formatDate(p.fertileEnd, t) }));
  }

  // Son 7 günün notları (gün notu ve ruh hâli kayıtlarına eklenen notlar), yeniden eskiye.
  const notes: { key: string; day: ISODate; time?: string; text: string }[] = [];
  if (perms.notes) {
    for (let i = 0; i < 7; i++) {
      const day = addDays(today, -i);
      const log = owner.logs[day];
      if (!log) continue;
      const dayNotes = [...(log.moodEntries ?? [])]
        .reverse()
        .filter((e) => e.note)
        .map((e) => ({ key: e.id, day, time: e.time, text: e.note! }));
      notes.push(...dayNotes);
      if (log.note) notes.push({ key: `${day}-note`, day, text: log.note });
    }
  }

  const moodEntries = perms.mood ? (owner.logs[today]?.moodEntries ?? []) : [];
  const hasEstimate = (perms.predictions || perms.fertileWindow) && !!p;

  return (
    <Card style={{ borderColor: colors.sage }}>
      <Text style={type.heading}>{format(t.partner.title, { name })}</Text>
      {hasEstimate ? <EstimateBadge label={t.common.estimate} /> : null}
      {lines.map((l) => (
        <Body key={l}>{l}</Body>
      ))}

      {perms.mood ? (
        <View style={{ gap: 4, marginTop: space.xs }}>
          <Text style={[type.small, { fontWeight: '600', color: colors.text }]}>{t.partner.moodToday}</Text>
          {moodEntries.length ? (
            moodEntries.map((e) => (
              <Body key={e.id}>
                {e.time ? `${formatTime(e.time, t)}  ` : ''}
                {e.moods.map((m) => `${MOOD_EMOJI[m]} ${t.mood.names[m]}`).join(', ')}
              </Body>
            ))
          ) : (
            <Small>{t.partner.moodNone}</Small>
          )}
        </View>
      ) : null}

      {perms.notes ? (
        <View style={{ gap: 6, marginTop: space.xs }}>
          <Text style={[type.small, { fontWeight: '600', color: colors.text }]}>{t.partner.notesTitle}</Text>
          {notes.length ? (
            notes.slice(0, 6).map((n) => (
              <View key={n.key} style={{ borderLeftWidth: 3, borderLeftColor: colors.primarySoft, paddingLeft: space.sm, gap: 2 }}>
                <Small>
                  {n.day === today ? t.calendar.legendToday : formatDate(n.day, t, { day: 'numeric', month: 'long', weekday: 'short' })}
                  {n.time ? ` · ${formatTime(n.time, t)}` : ''}
                </Small>
                <Body>{n.text}</Body>
              </View>
            ))
          ) : (
            <Small>{t.partner.notesNone}</Small>
          )}
        </View>
      ) : null}

      {perms.supportReminders ? (
        <View style={{ backgroundColor: colors.cardMuted, borderRadius: 12, padding: space.md, marginTop: space.xs }}>
          <Body>💬 {t.partner.support}</Body>
        </View>
      ) : null}

      <Divider />
      <Small>{format(t.partner.onlyAllowed, { name })}</Small>
      {hasEstimate ? <Small>{t.today.disclaimer}</Small> : null}
      <Small>{t.partner.sameDevice}</Small>
    </Card>
  );
}

/** Gün ekranında: başka bir profilin o gün için paylaştıkları (yalnızca izinli alanlar). */
export function SharedDayCard({ owner, invite, t, date, today }: { owner: Profile; invite: Invite; t: Translation; date: ISODate; today: ISODate }) {
  const perms = invite.permissions;
  const kind = dayKind(calendarMarks(owner, today, perms), date);
  const log = owner.logs[date];
  const entries = perms.mood ? (log?.moodEntries ?? []) : [];
  const noteTexts = perms.notes
    ? [...(log?.moodEntries ?? []).filter((e) => e.note).map((e) => e.note!), ...(log?.note ? [log.note] : [])]
    : [];
  const kindLabel =
    kind === 'period'
      ? t.calendar.legendPeriod
      : kind === 'predicted'
        ? t.calendar.legendPredicted
        : kind === 'peak'
          ? t.calendar.legendPeak
          : kind === 'fertile'
            ? t.calendar.legendFertile
            : null;
  const nothing = !kindLabel && !entries.length && !noteTexts.length;

  return (
    <Card style={{ borderColor: colors.sage }}>
      <Text style={type.heading}>{format(t.partner.dayTitle, { name: owner.name })}</Text>
      {kindLabel ? (
        <View style={{ gap: 4 }}>
          {kind !== 'period' ? <EstimateBadge label={t.common.estimate} /> : null}
          <Body>{kindLabel}</Body>
        </View>
      ) : null}
      {entries.map((e) => (
        <Body key={e.id}>
          {e.time ? `${formatTime(e.time, t)}  ` : ''}
          {e.moods.map((m) => `${MOOD_EMOJI[m]} ${t.mood.names[m]}`).join(', ')}
        </Body>
      ))}
      {noteTexts.map((n, i) => (
        <View key={i} style={{ borderLeftWidth: 3, borderLeftColor: colors.primarySoft, paddingLeft: space.sm }}>
          <Body>{n}</Body>
        </View>
      ))}
      {nothing ? <Small>{t.partner.dayNothing}</Small> : null}
      <Small>{format(t.partner.onlyAllowed, { name: owner.name })}</Small>
    </Card>
  );
}
