/**
 * Native yerel bildirimler. Sunucu veya push yoktur; her şey cihazda planlanır.
 * Kilit ekranı: "Kilit ekranında ayrıntı göster" kapalıyken (varsayılan) yalnızca genel metin gösterilir.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { todayISO } from '@/domain/dates';
import { translations, type Translation } from '@/i18n/translations';
import { useStore } from '@/store/app-store';

import { planNotifications, type PlannedNotification } from './plan';

export type PermissionStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported';

const CHANNEL_ID = 'reminders';
const CATEGORY_LATE = 'late-check';
const CATEGORY_LATE_PRIVATE = 'late-check-private';
const ACTION_STARTED = 'started';
const ACTION_NOT_YET = 'not-yet';
const ACTION_OFF = 'off';
const MAX_SCHEDULED = 24;
const MOOD_REMINDER_ID = 'daily-mood';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function getNotificationPermission(): Promise<PermissionStatus> {
  const { status } = await Notifications.getPermissionsAsync();
  return status as PermissionStatus;
}

export async function requestNotificationPermission(): Promise<PermissionStatus> {
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return 'granted';
  const { status } = await Notifications.requestPermissionsAsync();
  return status as PermissionStatus;
}

async function setupChannelsAndCategories(t: Translation) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: t.notifications.channel,
      importance: AndroidImportance.DEFAULT,
      // Kilit ekranında içerik gizli kalsın.
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    });
  }
  // Ayrıntılı mod: üç aksiyon düğmesi.
  await Notifications.setNotificationCategoryAsync(CATEGORY_LATE, [
    { identifier: ACTION_STARTED, buttonTitle: t.notifications.actionStarted, options: { opensAppToForeground: true } },
    { identifier: ACTION_NOT_YET, buttonTitle: t.notifications.actionNotYet, options: { opensAppToForeground: true } },
    { identifier: ACTION_OFF, buttonTitle: t.notifications.actionOff, options: { opensAppToForeground: true } },
  ]);
  // Gizli mod: düğme metinleri de sağlık bilgisi içermez. "Reglim başladı" seçeneği uygulama içinde sunulur.
  await Notifications.setNotificationCategoryAsync(CATEGORY_LATE_PRIVATE, [
    { identifier: ACTION_NOT_YET, buttonTitle: t.notifications.actionLater, options: { opensAppToForeground: true } },
    { identifier: ACTION_OFF, buttonTitle: t.notifications.actionOff, options: { opensAppToForeground: true } },
  ]);
}

function contentFor(n: PlannedNotification, t: Translation, detailed: boolean): Notifications.NotificationContentInput {
  const data = { profileId: n.profileId, kind: n.kind };
  if (n.kind === 'late') {
    return detailed
      ? { title: t.notifications.lateTitle, body: t.notifications.lateBody, categoryIdentifier: CATEGORY_LATE, data }
      : {
          title: t.notifications.genericTitle,
          body: t.notifications.genericBody,
          categoryIdentifier: CATEGORY_LATE_PRIVATE,
          data,
        };
  }
  const body =
    n.goal === 'avoiding'
      ? t.notifications.fertileAvoiding
      : n.goal === 'trying'
        ? t.notifications.fertileTrying
        : t.notifications.fertileUnsure;
  return detailed
    ? { title: t.notifications.fertileTitle, body, data }
    : { title: t.notifications.genericTitle, body: t.notifications.genericBody, data };
}

/**
 * Uygulama kökünde bir kez render edilir: veri değişince planı yeniden kurar ve
 * bildirim düğmelerine verilen yanıtları işler.
 */
export function NotificationBridge() {
  const store = useStore();
  const { state, language } = store;
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  });

  // Plan: profiller, hatırlatma tercihleri, dil veya ayarlar değişince yeniden kurulur.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        if (!state.setupDone) {
          // Kurulum yapılmadı veya tüm veriler silindi: planlı bildirim kalmasın.
          await Notifications.cancelAllScheduledNotificationsAsync();
          return;
        }
        const t = translations[language];
        await setupChannelsAndCategories(t);
        await Notifications.cancelAllScheduledNotificationsAsync();
        if ((await getNotificationPermission()) !== 'granted' || cancelled) return;
        if (state.settings.moodReminder) {
          // Soru genel bir metindir; sağlık ayrıntısı içermez.
          const [hour, minute] = state.settings.moodReminderTime.split(':').map(Number);
          await Notifications.scheduleNotificationAsync({
            identifier: MOOD_REMINDER_ID,
            content: { title: t.notifications.genericTitle, body: t.mood.notifBody, data: { kind: 'mood' } },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL_ID },
          });
        }
        const planned = planNotifications(state, new Date()).slice(0, MAX_SCHEDULED);
        for (const n of planned) {
          await Notifications.scheduleNotificationAsync({
            identifier: n.key.replace(/[^a-zA-Z0-9-]/g, '-'),
            content: contentFor(n, t, state.settings.detailedNotifications),
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.date, channelId: CHANNEL_ID },
          });
        }
      } catch (e) {
        console.warn('[notifications] planlama başarısız', e);
      }
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state, language]);

  // Yanıtlar (soğuk açılış dahil).
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!response) return;
    const id = `${response.notification.request.identifier}:${response.actionIdentifier}:${response.notification.date}`;
    if (handled.current === id) return;
    handled.current = id;
    const s = storeRef.current;
    const data = response.notification.request.content.data as { profileId?: string; kind?: string } | undefined;
    if (data?.kind === 'mood') {
      router.navigate('/');
      Notifications.clearLastNotificationResponse();
      return;
    }
    const profileId = data?.profileId;
    if (!profileId || !s.state.profiles.some((p) => p.id === profileId)) return;
    s.setActiveProfile(profileId);
    switch (response.actionIdentifier) {
      case ACTION_STARTED:
        s.markPeriodStarted(profileId, todayISO());
        break;
      case ACTION_NOT_YET:
        s.answerNotYet(profileId);
        break;
      case ACTION_OFF:
        s.updateReminder(profileId, { lateReminders: false });
        break;
      default:
        break;
    }
    router.navigate('/');
    Notifications.clearLastNotificationResponse();
  }, [response]);

  return null;
}
