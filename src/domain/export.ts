import type { AppState } from './types';

/** Kullanıcının tüm verilerini okunabilir bir JSON olarak hazırlar. */
export function buildExport(state: AppState, exportedAt = new Date()): string {
  return JSON.stringify(
    {
      app: 'More You',
      format: 1,
      exportedAt: exportedAt.toISOString(),
      language: state.language,
      settings: state.settings,
      profiles: state.profiles.map((p) => ({
        name: p.name,
        gender: p.gender,
        isOwner: p.isOwner,
        cycle: p.cycle,
        periodDays: p.periodDays,
        logs: p.logs,
        invites: p.invites.map((i) => ({
          name: i.name,
          createdAt: i.createdAt,
          revoked: i.revoked,
          permissions: i.permissions,
        })),
        reminders: state.reminders[p.id] ?? null,
      })),
    },
    null,
    2,
  );
}
