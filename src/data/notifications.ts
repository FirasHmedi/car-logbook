import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { t } from '@/i18n';
import { nameOf } from '@/i18n/labels';
import { dateFromDay, dayFromDate } from '@/lib/dates';
import { currentMileage } from '@/lib/logbook';
import { computeDue, notificationChanges } from '@/lib/reminders';

import type { Repo, Snapshot } from './types';

const CHANNEL_ID = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export const notificationsAvailable = true;

async function ensureChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name: t('channelName'), importance: AndroidImportance.DEFAULT });
  }
}

/** Asks for the permission. Called only when the user turns a notification on. */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    await ensureChannel();
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
    return perm.granted;
  } catch {
    return false;
  }
}

export async function cancelNotification(id: string | null): Promise<void> {
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // already gone
  }
}

/**
 * Keeps one notification per reminder with "notify" on, at 9:00 on its due date. Never asks for
 * the permission. Returns true when it changed something in the database.
 */
export async function syncNotifications(snapshot: Snapshot, repo: Repo): Promise<boolean> {
  const today = dayFromDate(new Date());
  const items = snapshot.reminders.flatMap((reminder) => {
    const vehicle = snapshot.vehicles.find((v) => v.id === reminder.vehicleId);
    if (!vehicle) return [];
    const mileage = currentMileage(vehicle, snapshot.services, snapshot.fuel).mileage;
    return [{ reminder, vehicle, due: computeDue(reminder, snapshot.services, mileage, today, vehicle.units) }];
  });
  const changes = notificationChanges(items, today);
  if (changes.length === 0) return false;
  let granted = false;
  try {
    granted = (await Notifications.getPermissionsAsync()).granted;
    if (granted) await ensureChannel();
  } catch {
    granted = false;
  }
  let changed = false;
  for (const change of changes) {
    const item = items.find((i) => i.reminder.id === change.reminderId);
    if (!item) continue;
    if (change.scheduleFor && !granted) continue;
    await cancelNotification(change.cancel);
    let id: string | null = null;
    if (change.scheduleFor) {
      try {
        const when = dateFromDay(change.scheduleFor);
        when.setHours(9, 0, 0, 0);
        id = await Notifications.scheduleNotificationAsync({
          content: { title: t('notifTitle', { item: nameOf(item.reminder) }), body: t('notifBody', { vehicle: item.vehicle.name }) },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL_ID },
        });
      } catch {
        id = null;
      }
    }
    await repo.setReminderNotification(change.reminderId, id, id ? change.scheduleFor : null);
    changed = true;
  }
  return changed;
}
