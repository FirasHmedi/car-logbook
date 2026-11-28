import type { Repo, Snapshot } from './types';

export const notificationsAvailable = false;

export async function requestNotificationPermission(): Promise<boolean> {
  return false;
}

export async function cancelNotification(_id: string | null): Promise<void> {}

export async function syncNotifications(_snapshot: Snapshot, _repo: Repo): Promise<boolean> {
  return false;
}
