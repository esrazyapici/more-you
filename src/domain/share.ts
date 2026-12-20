/**
 * Paylaşılan özet: yalnızca açıkça izin verilen bilgileri içerir.
 * Hassas bilgiler (ruh hâli, ağrı, belirtiler, notlar) yalnızca ilgili izin açıksa eklenir.
 */
import { format, formatDate, type Translation } from '@/i18n/translations';

import { periodStarts, predict } from './cycle';
import { addDays, type ISODate } from './dates';
import { MOOD_EMOJI } from './mood';
import type { Invite, Profile, SharePermissions } from './types';

export function sharedCount(permissions: SharePermissions): number {
  return Object.values(permissions).filter(Boolean).length;
}

export function inviteMessage(invite: Invite, t: Translation): string {
  // Davet mesajı sağlık bilgisi içermez.
  return format(t.invite.message, { name: invite.name, code: invite.code });
}

export function buildSummary(profile: Profile, invite: Invite, t: Translation, today: ISODate): string {
  const perms = invite.revoked ? null : invite.permissions;
  const lines: string[] = [format(t.invite.summaryTitle, { name: invite.name }), ''];
  if (!perms || sharedCount(perms) === 0) {
    lines.push(t.invite.summaryNothing);
    return lines.join('\n');
  }
  const k = t.invite.keys;
  const long = { day: 'numeric', month: 'long', year: 'numeric' } as const;
  const p = predict(profile, today);

  if (perms.periodDates) {
    const starts = periodStarts(profile.periodDays).filter((d) => d <= today).slice(-3);
    if (starts.length) lines.push(`${k.periodDates}: ${starts.map((d) => formatDate(d, t, long)).join(', ')}`);
  }
  if (perms.predictions && p) lines.push(`${k.predictions}: ${formatDate(p.nextStart, t, long)}`);
  if (perms.fertileWindow && p) {
    lines.push(`${k.fertileWindow}: ${formatDate(p.fertileStart, t)} – ${formatDate(p.fertileEnd, t)}`);
  }
  if (perms.supportReminders) lines.push(t.invite.supportExample);

  const sensitive = perms.mood || perms.pain || perms.symptoms || perms.notes;
  if (sensitive) {
    for (let i = 6; i >= 0; i--) {
      const day = addDays(today, -i);
      const log = profile.logs[day];
      if (!log) continue;
      const parts: string[] = [];
      if (perms.mood && log.moodEntries?.length) {
        const moods = log.moodEntries
          .map((e) => e.moods.map((m) => `${MOOD_EMOJI[m]} ${t.mood.names[m]}`).join(', '))
          .join(' → ');
        parts.push(`${t.log.mood}: ${moods}`);
      } else if (perms.mood && log.mood) {
        parts.push(`${t.log.mood}: ${t.log.moods[log.mood - 1]}`);
      }
      if (perms.pain && log.pain !== undefined) parts.push(`${t.log.pain}: ${t.log.pains[log.pain]}`);
      if (perms.symptoms && log.symptoms.length) {
        parts.push(
          `${t.log.symptoms}: ${log.symptoms.map((s) => t.log.symptomNames[s as keyof typeof t.log.symptomNames] ?? s).join(', ')}`,
        );
      }
      if (perms.notes && log.note) parts.push(`${t.log.note}: ${log.note}`);
      if (perms.notes && perms.mood) {
        for (const e of log.moodEntries ?? []) if (e.note) parts.push(`${t.mood.note}: ${e.note}`);
      }
      if (parts.length) lines.push(`${formatDate(day, t)} — ${parts.join(' · ')}`);
    }
  }
  if (perms.predictions || perms.fertileWindow) lines.push('', t.invite.summaryEstimate);
  return lines.join('\n');
}
