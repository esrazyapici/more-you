import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { MonthCalendar } from '@/components/month-calendar';
import { MoodEntryRow, MoodPicker } from '@/components/mood';
import { PartnerCard } from '@/components/partner-card';
import { Body, Button, Card, Divider, EstimateBadge, Icon, Row, Screen, Small } from '@/components/ui';
import { colors, space, type } from '@/constants/theme';
import { predict, shouldShowLateCheck, upcomingPeriods } from '@/domain/cycle';
import { diffDays, todayISO } from '@/domain/dates';
import { nowTime } from '@/domain/mood';
import { sharesFor } from '@/domain/partner';
import type { MoodKey } from '@/domain/types';
import { format, formatDate, formatTime } from '@/i18n/translations';
import { useStore } from '@/store/app-store';

export default function Home() {
  const { t, state, language, profile, reminder, markPeriodStarted, answerNotYet, updateReminder, saveMoodEntry } = useStore();
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<MoodKey[]>([]);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  if (!profile) return null;

  const today = todayISO();
  const p = predict(profile, today);
  const entries = profile.logs[today]?.moodEntries ?? [];
  const isPeriodToday = profile.periodDays.includes(today);
  const showLate = shouldShowLateCheck(profile, reminder, today);
  const goal = profile.cycle?.goal ?? null;
  const shares = sharesFor(state, profile.id);
  // Kendi döngü takibi yoksa takvimde, paylaşım izni olan kişinin günleri gösterilir.
  const calendarShare = profile.cycle
    ? undefined
    : shares.find(({ invite: i }) => i.permissions.periodDates || i.permissions.predictions || i.permissions.fertileWindow);
  const calendarSource = calendarShare
    ? { profile: calendarShare.owner, show: calendarShare.invite.permissions, name: calendarShare.owner.name }
    : undefined;
  const openDay = (date: string) => router.push({ pathname: '/log', params: { date } });

  const toggle = (k: MoodKey) => {
    setSavedAt(null);
    setSelected((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));
  };

  const quickSave = () => {
    if (!selected.length) return;
    const time = nowTime();
    saveMoodEntry(profile.id, today, { moods: selected, time });
    setSelected([]);
    setSavedAt(time);
  };

  let nextText = '';
  let fertileText: string | null = null;
  if (p) {
    const until = diffDays(today, p.nextStart);
    nextText =
      until > 0
        ? format(t.today.nextPeriodIn, { n: until })
        : until === 0
          ? t.today.nextPeriodToday
          : format(t.today.nextPeriodPassed, { n: -until });
    if (today >= p.fertileStart && today <= p.fertileEnd) fertileText = t.today.fertileNow;
    else if (today < p.fertileStart) fertileText = format(t.today.fertileSoon, { n: diffDays(today, p.fertileStart) });
  }

  return (
    <Screen safeTop>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.xs }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.small, { textTransform: 'capitalize' }]}>
            {formatDate(today, t, { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
          <Text style={type.title} accessibilityRole="header">
            {format(t.today.greeting, { name: profile.name })}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.tabs.profiles}
          onPress={() => router.push('/profiles')}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={[type.heading, { color: colors.primary }]}>{profile.name.slice(0, 1).toLocaleUpperCase(t.locale)}</Text>
        </Pressable>
      </View>

      {notice ? (
        <Card tone="primary">
          <Body>{notice}</Body>
        </Card>
      ) : null}

      {showLate ? (
        <Card tone="warn">
          <Text style={type.heading}>{t.today.lateTitle}</Text>
          <Body>{t.today.lateBody}</Body>
          <View style={{ gap: space.sm, marginTop: space.xs }}>
            <Button
              label={t.today.lateStarted}
              onPress={() => {
                markPeriodStarted(profile.id, today);
                setNotice(t.today.periodToday);
              }}
            />
            <Button
              label={t.today.lateNotYet}
              variant="secondary"
              onPress={() => setNotice(format(t.today.snoozed, { n: answerNotYet(profile.id) }))}
            />
            <Button
              label={t.today.lateOff}
              variant="ghost"
              onPress={() => {
                updateReminder(profile.id, { lateReminders: false });
                setNotice(t.today.remindersOff);
              }}
            />
          </View>
        </Card>
      ) : null}

      {shares.map(({ owner, invite }) => (
        <PartnerCard key={invite.id} owner={owner} invite={invite} t={t} today={today} />
      ))}

      {/* Günlük ruh hâli */}
      <Card style={{ gap: space.md }}>
        <View style={{ gap: 4 }}>
          <Text style={[type.heading, { fontSize: 20 }]}>{t.mood.question}</Text>
          <Small>{entries.length ? t.mood.addAnother : t.mood.questionHint}</Small>
        </View>
        <MoodPicker selected={selected} onToggle={toggle} t={t} />
        {selected.length ? (
          <View style={{ gap: space.xs }}>
            <Button label={`${t.mood.saveNow} · ${formatTime(nowTime(), t)}`} onPress={quickSave} />
            <Button
              label={t.mood.addDetails}
              variant="ghost"
              compact
              onPress={() => {
                router.push({ pathname: '/mood', params: { date: today, moods: selected.join(',') } });
                setSelected([]);
              }}
            />
          </View>
        ) : null}
        {savedAt ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} size={18} color={colors.sage} />
            <Small style={{ color: colors.sage, fontWeight: '600' }}>{format(t.mood.savedAt, { time: formatTime(savedAt, t) })}</Small>
          </View>
        ) : null}

        {entries.length ? (
          <View>
            <Divider />
            <Text style={[type.small, { fontWeight: '600', color: colors.text, marginTop: space.xs }]}>{t.mood.todayEntries}</Text>
            {entries.map((e) => (
              <MoodEntryRow
                key={e.id}
                entry={e}
                t={t}
                onPress={() => router.push({ pathname: '/mood', params: { date: today, entryId: e.id } })}
              />
            ))}
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => openDay(today)}
          style={({ pressed }) => [
            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 },
            pressed && { opacity: 0.6 },
          ]}>
          <View style={{ flex: 1 }}>
            <Text style={[type.body, { color: colors.primary, fontWeight: '600' }]}>{t.mood.openDay}</Text>
            <Small>{isPeriodToday ? t.today.periodToday : t.mood.otherHint}</Small>
          </View>
          <Icon name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={18} color={colors.primary} />
        </Pressable>
      </Card>

      {/* Takvim */}
      <Card style={{ paddingHorizontal: space.md }}>
        <MonthCalendar profile={profile} today={today} language={language} t={t} onPressDay={openDay} source={calendarSource} />
      </Card>

      {/* Döngü özeti */}
      {p ? (
        <Card>
          <EstimateBadge label={t.common.estimate} />
          <Text style={[type.title, { fontSize: 24 }]}>{format(t.today.cycleDay, { n: p.cycleDay })}</Text>
          <View style={{ gap: space.sm }}>
            <InfoLine color={colors.period} dashed text={`${nextText} · ${formatDate(p.nextStart, t)}`} />
            {fertileText ? (
              <InfoLine
                color={colors.fertile}
                dashed
                text={`${fertileText} · ${formatDate(p.fertileStart, t)} – ${formatDate(p.fertileEnd, t)}`}
              />
            ) : null}
          </View>
          <Divider />
          <Text style={[type.small, { fontWeight: '600', color: colors.text }]}>{t.calendar.upcoming}</Text>
          {upcomingPeriods(profile, today, 3).map((u) => (
            <View key={u.start} style={{ gap: 1 }}>
              <Body>
                {format(t.calendar.periodOn, { date: formatDate(u.start, t, { day: 'numeric', month: 'long', year: 'numeric' }) })}
              </Body>
              <Small>{format(t.calendar.fertileRange, { from: formatDate(u.fertileStart, t), to: formatDate(u.fertileEnd, t) })}</Small>
            </View>
          ))}
          <Small style={{ marginTop: space.xs }}>{t.today.disclaimer}</Small>
          {goal === 'avoiding' ? <Small style={{ color: '#8A5A1F' }}>{t.today.avoidingShort}</Small> : null}
          {!isPeriodToday && !showLate ? (
            <Row>
              <Button
                label={t.today.markPeriod}
                variant="secondary"
                compact
                onPress={() => {
                  markPeriodStarted(profile.id, today);
                  setNotice(t.today.periodToday);
                }}
              />
            </Row>
          ) : null}
        </Card>
      ) : profile.cycle || calendarSource ? null : (
        <Card muted>
          <Text style={type.heading}>{t.today.noCycle}</Text>
          <Small>{t.today.noCycleHint}</Small>
          <Row>
            <Button label={t.today.setupCycle} variant="secondary" compact onPress={() => router.push('/cycle-setup')} />
          </Row>
        </Card>
      )}
    </Screen>
  );
}

function InfoLine({ color, text, dashed }: { color: string; text: string; dashed?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 4,
          borderWidth: 1.5,
          borderColor: color,
          borderStyle: dashed ? 'dashed' : 'solid',
          backgroundColor: color + '33',
        }}
      />
      <Body style={{ flex: 1 }}>{text}</Body>
    </View>
  );
}
