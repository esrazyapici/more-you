import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Body, Button, Card, EstimateBadge, Row, Screen, Small, Title } from '@/components/ui';
import { colors, space, type } from '@/constants/theme';
import { predict, shouldShowLateCheck } from '@/domain/cycle';
import { diffDays, todayISO } from '@/domain/dates';
import { format, formatDate } from '@/i18n/translations';
import { useStore } from '@/store/app-store';

export default function Today() {
  const { t, profile, reminder, markPeriodStarted, answerNotYet, updateReminder } = useStore();
  const [notice, setNotice] = useState<string | null>(null);
  if (!profile) return null;

  const today = todayISO();
  const p = predict(profile, today);
  const log = profile.logs[today];
  const isPeriodToday = profile.periodDays.includes(today);
  const showLate = shouldShowLateCheck(profile, reminder, today);
  const goal = profile.cycle?.goal ?? null;
  const openLog = () => router.push({ pathname: '/log', params: { date: today } });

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
      <Title subtitle={formatDate(today, t, { weekday: 'long', day: 'numeric', month: 'long' })}>
        {format(t.today.greeting, { name: profile.name })}
      </Title>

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

      {p ? (
        <Card>
          <EstimateBadge label={t.common.estimate} />
          <Text style={[type.title, { fontSize: 30 }]}>{format(t.today.cycleDay, { n: p.cycleDay })}</Text>
          <View style={{ gap: space.sm }}>
            <InfoLine color={colors.period} text={`${nextText} · ${formatDate(p.nextStart, t)}`} />
            {fertileText ? (
              <InfoLine
                color={colors.fertile}
                text={`${fertileText} · ${formatDate(p.fertileStart, t)} – ${formatDate(p.fertileEnd, t)}`}
              />
            ) : null}
          </View>
          <Small style={{ marginTop: space.xs }}>{t.today.disclaimer}</Small>
          {goal === 'avoiding' ? <Small style={{ color: '#8A5A1F' }}>{t.today.avoidingShort}</Small> : null}
        </Card>
      ) : profile.cycle ? null : (
        <Card muted>
          <Text style={type.heading}>{t.today.noCycle}</Text>
          <Small>{t.today.noCycleHint}</Small>
          <Row>
            <Button label={t.today.setupCycle} variant="secondary" compact onPress={() => router.push('/cycle-setup')} />
          </Row>
        </Card>
      )}

      <Card>
        <Text style={type.heading}>{t.today.howAreYou}</Text>
        {log || isPeriodToday ? (
          <View style={{ gap: 4 }}>
            {log ? <Small>{t.today.loggedSummary}</Small> : null}
            {isPeriodToday ? <Small>{t.today.periodToday}</Small> : null}
          </View>
        ) : null}
        <Button label={log ? t.today.editToday : t.today.logToday} onPress={openLog} />
        {profile.cycle && !isPeriodToday && !showLate ? (
          <Button
            label={t.today.markPeriod}
            variant="ghost"
            onPress={() => {
              markPeriodStarted(profile.id, today);
              setNotice(t.today.periodToday);
            }}
          />
        ) : null}
      </Card>
    </Screen>
  );
}

function InfoLine({ color, text }: { color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Body style={{ flex: 1 }}>{text}</Body>
    </View>
  );
}
