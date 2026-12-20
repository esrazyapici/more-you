import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { Button, Card, Divider, Screen, SectionTitle, Segmented, Small, Stepper, SwitchRow, Title } from '@/components/ui';
import { buildExport } from '@/domain/export';
import { todayISO } from '@/domain/dates';
import type { Gender, Language, PregnancyGoal } from '@/domain/types';
import { format, formatTime } from '@/i18n/translations';
import { confirmAction, showMessage } from '@/lib/dialog';
import { exportJSON } from '@/lib/export-data';
import {
  getNotificationPermission,
  requestNotificationPermission,
  type PermissionStatus,
} from '@/notifications';
import { useStore } from '@/store/app-store';

export default function Settings() {
  const { t, language, state, profile, reminder, setLanguage, updateProfile, setGoal, updateReminder, updateSettings, deleteAll, loadDemo } =
    useStore();
  const [permission, setPermission] = useState<PermissionStatus>('undetermined');

  useEffect(() => {
    getNotificationPermission().then(setPermission).catch(() => setPermission('unsupported'));
  }, []);

  if (!profile) return null;

  const isWeb = Platform.OS === 'web';

  /** Bir bildirim seçeneği açılırken gerekirse izin ister. */
  const enable = async (apply: () => void) => {
    apply();
    if (isWeb) return;
    const status = await requestNotificationPermission();
    setPermission(status);
    if (status !== 'granted') showMessage(t.settings.notifDenied);
  };

  const doExport = async () => {
    try {
      await exportJSON(`more-you-${todayISO()}.json`, buildExport(state));
      if (isWeb) showMessage(t.settings.exportDone);
    } catch (e) {
      showMessage(String(e));
    }
  };

  const doDelete = () =>
    confirmAction({
      title: t.settings.deleteAll,
      message: t.settings.deleteAllConfirm,
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      destructive: true,
      onConfirm: () => {
        deleteAll();
        router.replace('/onboarding');
      },
    });

  return (
    <Screen safeTop>
      <Title>{t.settings.title}</Title>

      <SectionTitle>{t.settings.language}</SectionTitle>
      <Segmented<Language>
        options={[
          { value: 'tr', label: 'Türkçe' },
          { value: 'en', label: 'English' },
        ]}
        value={language}
        onChange={setLanguage}
      />

      <SectionTitle>{t.settings.gender}</SectionTitle>
      <Small>{t.settings.genderHint}</Small>
      <Segmented<Gender>
        options={[
          { value: 'female', label: t.onboarding.female },
          { value: 'male', label: t.onboarding.male },
        ]}
        value={profile.gender}
        onChange={(g) => updateProfile(profile.id, { gender: g })}
      />

      <SectionTitle>{t.settings.cycle}</SectionTitle>
      <Card>
        <Small>{profile.cycle ? t.profiles.cycleOn : t.profiles.cycleOff}</Small>
        <Button
          label={profile.cycle ? t.settings.cycleEdit : t.settings.cycleSetup}
          variant="secondary"
          onPress={() => router.push('/cycle-setup')}
        />
        {profile.cycle ? (
          <>
            <Small>{t.settings.goal}</Small>
            <Segmented<PregnancyGoal>
              options={[
                { value: 'trying', label: t.cycleSetup.goals.trying },
                { value: 'avoiding', label: t.cycleSetup.goals.avoiding },
                { value: 'unsure', label: t.cycleSetup.goals.unsure },
              ]}
              value={profile.cycle.goal}
              onChange={(g) => setGoal(profile.id, g)}
            />
            {profile.cycle.goal === 'avoiding' ? (
              <Card tone="warn">
                <Small>{t.cycleSetup.avoidingWarning}</Small>
              </Card>
            ) : null}
          </>
        ) : null}
      </Card>

      <SectionTitle>{t.settings.notifications}</SectionTitle>
      <Card>
        <SwitchRow
          label={t.mood.reminder}
          hint={t.mood.reminderHint}
          value={state.settings.moodReminder}
          onChange={(v) => (v ? enable(() => updateSettings({ moodReminder: true })) : updateSettings({ moodReminder: false }))}
        />
        {state.settings.moodReminder ? (
          <Stepper
            label={t.mood.reminderTime}
            value={toSlot(state.settings.moodReminderTime)}
            min={0}
            max={95}
            onChange={(slot) => updateSettings({ moodReminderTime: fromSlot(slot) })}
            format={(slot) => formatTime(fromSlot(slot), t)}
          />
        ) : null}
        <Divider />
        <SwitchRow
          label={t.settings.lateReminders}
          hint={t.settings.lateRemindersHint}
          value={reminder.lateReminders}
          onChange={(v) =>
            v ? enable(() => updateReminder(profile.id, { lateReminders: true })) : updateReminder(profile.id, { lateReminders: false })
          }
        />
        <SwitchRow
          label={t.settings.fertileReminders}
          hint={t.settings.fertileRemindersHint}
          value={reminder.fertileReminders}
          disabled={!profile.cycle}
          onChange={(v) =>
            v
              ? enable(() => updateReminder(profile.id, { fertileReminders: true }))
              : updateReminder(profile.id, { fertileReminders: false })
          }
        />
        <SwitchRow
          label={t.settings.detailed}
          hint={t.settings.detailedHint}
          value={state.settings.detailedNotifications}
          onChange={(v) => updateSettings({ detailedNotifications: v })}
        />
        {isWeb ? <Small>{t.settings.notifWeb}</Small> : null}
        {!isWeb && permission !== 'granted' ? (
          <>
            {permission === 'denied' ? <Small>{t.settings.notifDenied}</Small> : null}
            <Button
              label={t.settings.notifPermission}
              variant="secondary"
              compact
              onPress={() => requestNotificationPermission().then(setPermission)}
            />
          </>
        ) : null}
      </Card>

      <SectionTitle>{t.settings.privacy}</SectionTitle>
      <Card>
        <Button label={t.settings.privacyOpen} variant="secondary" onPress={() => router.push('/privacy')} />
        <Button label={t.settings.export} variant="secondary" onPress={doExport} />
        <Button label={t.settings.deleteAll} variant="danger" onPress={doDelete} />
      </Card>

      <SectionTitle>{t.demo.load}</SectionTitle>
      <Card muted>
        <Small>{t.demo.hint}</Small>
        <Button
          label={t.demo.load}
          variant="secondary"
          onPress={() =>
            confirmAction({
              title: t.demo.load,
              message: t.demo.confirm,
              confirmLabel: t.common.continue,
              cancelLabel: t.common.cancel,
              onConfirm: () => {
                loadDemo();
                router.navigate('/');
                showMessage(t.demo.switchHint);
              },
            })
          }
        />
      </Card>

      <Small style={{ textAlign: 'center' }}>{format(t.settings.version, { v: Constants.expoConfig?.version ?? '1.0.0' })}</Small>
    </Screen>
  );
}

/** 15 dakikalık dilimler: 0 → 00:00, 95 → 23:45 */
function toSlot(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 4 + Math.round(m / 15);
}

function fromSlot(slot: number): string {
  return `${String(Math.floor(slot / 4)).padStart(2, '0')}:${String((slot % 4) * 15).padStart(2, '0')}`;
}
