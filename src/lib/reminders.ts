import { addMonthsToDay, daysBetween, type IsoDay } from './dates';
import type { ServiceEntry, ServiceType } from './logbook';
import { soonDistance, type UnitSystem } from './units';

export interface Reminder {
  id: number;
  vehicleId: number;
  type: ServiceType;
  /** Free label for "other". */
  label: string;
  /** Every N months (null: not by date). */
  everyMonths: number | null;
  /** Every N km or miles, in the vehicle's unit (null: not by mileage). */
  everyDistance: number | null;
  /** Last time it was done, as typed when the reminder was created. */
  lastDate: IsoDay;
  lastMileage: number | null;
  /** Local notification on the due date (date-based reminders only). */
  notify: boolean;
  notificationId: string | null;
  /** Due date the current notification was scheduled for. */
  notifiedFor: IsoDay | null;
}

export type DueStatus = 'ok' | 'soon' | 'overdue';

export interface Due {
  reminderId: number;
  /** When it was last done: the latest matching service, or the reminder's own start. */
  baseDate: IsoDay;
  baseMileage: number | null;
  dueDate: IsoDay | null;
  dueMileage: number | null;
  /** Negative when late. */
  daysLeft: number | null;
  distanceLeft: number | null;
  status: DueStatus;
  /** Lower is more urgent; compares reminders by date and by mileage on one scale. */
  urgency: number;
  /** What comes first: the date or the mileage (null when only one is known). */
  first: 'date' | 'distance' | null;
}

export const SOON_DAYS = 30;

function sameKind(r: Pick<Reminder, 'type' | 'label'>, s: Pick<ServiceEntry, 'type' | 'label'>): boolean {
  if (r.type !== s.type) return false;
  if (r.type !== 'other') return true;
  return r.label.trim().toLocaleLowerCase() === s.label.trim().toLocaleLowerCase();
}

/**
 * Last time the reminder's service was done: the most recent matching service of the vehicle
 * when it is not older than the reminder's start, else the start typed with the reminder.
 */
export function reminderBase(reminder: Reminder, services: readonly ServiceEntry[]): { date: IsoDay; mileage: number | null } {
  let base = { date: reminder.lastDate, mileage: reminder.lastMileage };
  for (const s of services) {
    if (s.vehicleId !== reminder.vehicleId || !sameKind(reminder, s)) continue;
    const later = s.date > base.date || (s.date === base.date && (s.mileage ?? -1) > (base.mileage ?? -1));
    if (later) base = { date: s.date, mileage: s.mileage ?? null };
  }
  return base;
}

/**
 * When a reminder is due: by date and/or by mileage, whichever comes first.
 * "Soon" means within 30 days or within 1 000 km (600 miles).
 */
export function computeDue(
  reminder: Reminder,
  services: readonly ServiceEntry[],
  mileageNow: number,
  today: IsoDay,
  units: UnitSystem,
): Due {
  const base = reminderBase(reminder, services);
  const dueDate = reminder.everyMonths && reminder.everyMonths > 0 ? addMonthsToDay(base.date, reminder.everyMonths) : null;
  const dueMileage =
    reminder.everyDistance && reminder.everyDistance > 0 && base.mileage !== null ? base.mileage + reminder.everyDistance : null;
  const daysLeft = dueDate ? daysBetween(today, dueDate) : null;
  const distanceLeft = dueMileage !== null ? dueMileage - mileageNow : null;
  const soonKm = soonDistance(units);

  let status: DueStatus = 'ok';
  if ((daysLeft !== null && daysLeft < 0) || (distanceLeft !== null && distanceLeft < 0)) status = 'overdue';
  else if ((daysLeft !== null && daysLeft <= SOON_DAYS) || (distanceLeft !== null && distanceLeft <= soonKm)) status = 'soon';

  const byDate = daysLeft !== null ? daysLeft / SOON_DAYS : Number.POSITIVE_INFINITY;
  const byDistance = distanceLeft !== null ? distanceLeft / soonKm : Number.POSITIVE_INFINITY;
  const urgency = Math.min(byDate, byDistance);
  const first = daysLeft !== null && distanceLeft !== null ? (byDate <= byDistance ? 'date' : 'distance') : null;

  return {
    reminderId: reminder.id,
    baseDate: base.date,
    baseMileage: base.mileage,
    dueDate,
    dueMileage,
    daysLeft,
    distanceLeft,
    status,
    urgency,
    first,
  };
}

/** Reminders of a vehicle with their due state, most urgent first. */
export function dueList(
  reminders: readonly Reminder[],
  services: readonly ServiceEntry[],
  mileageNow: number,
  today: IsoDay,
  units: UnitSystem,
): { reminder: Reminder; due: Due }[] {
  return reminders
    .map((reminder) => ({ reminder, due: computeDue(reminder, services, mileageNow, today, units) }))
    .sort((a, b) => a.due.urgency - b.due.urgency || a.reminder.id - b.reminder.id);
}

export interface NotificationChange {
  reminderId: number;
  /** Notification to cancel first (already scheduled for another day, or no longer wanted). */
  cancel: string | null;
  /** Day to schedule a new notification for, at 9:00; null to schedule nothing. */
  scheduleFor: IsoDay | null;
}

/**
 * What to change in the scheduled notifications so that each reminder with `notify` on has one
 * notification on its due date. Due dates in the past or today get none (the app shows them).
 */
export function notificationChanges(
  items: readonly { reminder: Reminder; due: Pick<Due, 'dueDate'> }[],
  today: IsoDay,
): NotificationChange[] {
  const changes: NotificationChange[] = [];
  for (const { reminder, due } of items) {
    const wanted = reminder.notify && due.dueDate !== null && due.dueDate > today ? due.dueDate : null;
    const scheduled = reminder.notificationId ? reminder.notifiedFor : null;
    if (wanted === scheduled) continue;
    changes.push({ reminderId: reminder.id, cancel: reminder.notificationId, scheduleFor: wanted });
  }
  return changes;
}
