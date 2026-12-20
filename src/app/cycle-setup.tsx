import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Body, Button, Card, Chip, Field, Row, Screen, SectionTitle, Segmented, Small, Stepper } from '@/components/ui';
import { MAX_CYCLE, MAX_PERIOD, MIN_CYCLE, MIN_PERIOD, lastPeriodStart } from '@/domain/cycle';
import { addDays, isValidISO, todayISO } from '@/domain/dates';
import type { PregnancyGoal } from '@/domain/types';
import { format, formatDate } from '@/i18n/translations';
import { confirmAction } from '@/lib/dialog';
import { useStore } from '@/store/app-store';

const QUICK_DAYS = [0, 3, 7, 14, 21, 28];

export default function CycleSetup() {
  const { onboarding } = useLocalSearchParams<{ onboarding?: string }>();
  const { t, profile, setCycle, finishOnboarding } = useStore();
  const today = todayISO();
  const existing = profile?.cycle ?? null;

  const [lastStart, setLastStart] = useState(() => (profile && lastPeriodStart(profile, today)) || '');
  const [cycleLength, setCycleLength] = useState(existing?.cycleLength ?? 28);
  const [periodLength, setPeriodLength] = useState(existing?.periodLength ?? 5);
  const [goal, setGoal] = useState<PregnancyGoal | null>(existing?.goal ?? null);
  const [touched, setTouched] = useState(false);

  if (!profile) return null;

  const dateValid = isValidISO(lastStart) && lastStart <= today;

  const done = () => {
    if (onboarding) {
      finishOnboarding();
      router.replace('/');
    } else {
      router.back();
    }
  };

  const save = () => {
    setTouched(true);
    if (!dateValid) return;
    setCycle(profile.id, { cycleLength, periodLength, goal }, lastStart);
    done();
  };

  const disable = () =>
    confirmAction({
      title: t.cycleSetup.disable,
      message: t.cycleSetup.disableHint,
      confirmLabel: t.cycleSetup.disable,
      cancelLabel: t.common.cancel,
      onConfirm: () => {
        setCycle(profile.id, null);
        router.back();
      },
    });

  return (
    <Screen footer={<Button label={t.common.save} onPress={save} />}>
      <Small>{t.cycleSetup.subtitle}</Small>

      <Card>
        <Field
          label={t.cycleSetup.lastStart}
          hint={dateValid ? formatDate(lastStart, t, { day: 'numeric', month: 'long', year: 'numeric' }) : t.cycleSetup.lastStartHint}
          value={lastStart}
          onChangeText={(v) => setLastStart(v.trim())}
          placeholder={today}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={10}
          inputMode="numeric"
        />
        {touched && !dateValid ? <Small style={{ color: '#A2453A' }}>{t.cycleSetup.invalidDate}</Small> : null}
        <Small>{t.cycleSetup.quickPick}</Small>
        <Row>
          {QUICK_DAYS.map((n) => {
            const d = addDays(today, -n);
            return (
              <Chip
                key={n}
                label={n === 0 ? t.cycleSetup.todayLabel : format(t.cycleSetup.daysAgo, { n })}
                selected={lastStart === d}
                onPress={() => setLastStart(d)}
              />
            );
          })}
        </Row>
      </Card>

      <Card>
        <Stepper
          label={t.cycleSetup.cycleLength}
          value={cycleLength}
          min={MIN_CYCLE}
          max={MAX_CYCLE}
          onChange={setCycleLength}
          format={(n) => format(t.common.days, { n })}
        />
        <Stepper
          label={t.cycleSetup.periodLength}
          value={periodLength}
          min={MIN_PERIOD}
          max={MAX_PERIOD}
          onChange={setPeriodLength}
          format={(n) => format(t.common.days, { n })}
        />
      </Card>

      <SectionTitle>{t.cycleSetup.goal}</SectionTitle>
      <Small>{t.cycleSetup.goalHint}</Small>
      <Segmented<PregnancyGoal>
        options={[
          { value: 'trying', label: t.cycleSetup.goals.trying },
          { value: 'avoiding', label: t.cycleSetup.goals.avoiding },
          { value: 'unsure', label: t.cycleSetup.goals.unsure },
        ]}
        value={goal}
        onChange={setGoal}
      />
      {goal === 'avoiding' ? (
        <Card tone="warn">
          <Body>{t.cycleSetup.avoidingWarning}</Body>
        </Card>
      ) : null}

      <Card muted>
        <Small>{t.today.disclaimer}</Small>
      </Card>

      {existing && !onboarding ? <Button label={t.cycleSetup.disable} variant="danger" onPress={disable} /> : null}
    </Screen>
  );
}
