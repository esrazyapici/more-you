/**
 * Web: yerel bildirim planlanmaz (no-op). Hatırlatmalar uygulama içindeki
 * Bugün ekranında gösterilir.
 */
export type PermissionStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function getNotificationPermission(): Promise<PermissionStatus> {
  return 'unsupported';
}

export async function requestNotificationPermission(): Promise<PermissionStatus> {
  return 'unsupported';
}

export function NotificationBridge() {
  return null;
}
