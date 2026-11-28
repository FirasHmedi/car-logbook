import type { IsoDay } from './dates';
import { currentMileage, type FuelEntry, type ServiceEntry, type Vehicle } from './logbook';
import { dueList, type Due, type Reminder } from './reminders';

export interface WidgetRow {
  vehicleId: number;
  name: string;
  units: Vehicle['units'];
  /** Most urgent reminder of the vehicle, or null when it has none. */
  next: { reminder: Reminder; due: Due } | null;
}

/**
 * Vehicles shown on the "Next maintenance" widget, each with its most urgent reminder.
 * Vehicles with the most urgent item come first; vehicles without reminders come last.
 * Ties keep the order of the app's list.
 */
export function selectWidgetRows(
  vehicles: readonly Vehicle[],
  reminders: readonly Reminder[],
  services: readonly ServiceEntry[],
  fuel: readonly FuelEntry[],
  today: IsoDay,
  max = 3,
): WidgetRow[] {
  const rows = vehicles.map((v, index) => {
    const mileage = currentMileage(v, services, fuel).mileage;
    const list = dueList(
      reminders.filter((r) => r.vehicleId === v.id),
      services,
      mileage,
      today,
      v.units,
    );
    const row: WidgetRow = { vehicleId: v.id, name: v.name, units: v.units, next: list[0] ?? null };
    return { row, index };
  });
  const urgency = (r: WidgetRow) => (r.next ? r.next.due.urgency : Number.POSITIVE_INFINITY);
  rows.sort((a, b) => {
    const ua = urgency(a.row);
    const ub = urgency(b.row);
    if (ua !== ub) return ua < ub ? -1 : 1;
    return a.index - b.index;
  });
  return rows.slice(0, Math.max(0, max)).map((r) => r.row);
}

/** Deep link that opens a vehicle in the app. */
export function vehicleLink(vehicleId: number): string {
  return `carlogbook://vehicle/${vehicleId}`;
}
