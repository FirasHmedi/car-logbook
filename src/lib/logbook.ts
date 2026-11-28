import { daysBetween, type IsoDay } from './dates';

export const SERVICE_TYPES = ['oil', 'tyres', 'brakes', 'inspection', 'battery', 'other'] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export function isServiceType(value: string): value is ServiceType {
  return (SERVICE_TYPES as readonly string[]).includes(value);
}

export interface Vehicle {
  id: number;
  name: string;
  /** Last mileage typed by the user (km), and the day it was typed. */
  mileage: number;
  mileageDate: IsoDay;
}

export interface ServiceEntry {
  id: number;
  vehicleId: number;
  type: ServiceType;
  /** Free label for "other" (e.g. "Timing belt"); empty for the other types. */
  label: string;
  date: IsoDay;
  mileage: number | null;
  cost: number | null;
  notes: string;
}

/**
 * Current mileage of a vehicle: the highest of the mileage typed by the user and the
 * mileages of its maintenance entries, with the day it was known.
 */
export function currentMileage(
  vehicle: Pick<Vehicle, 'id' | 'mileage' | 'mileageDate'>,
  services: readonly Pick<ServiceEntry, 'vehicleId' | 'mileage' | 'date'>[],
): { mileage: number; date: IsoDay } {
  let best = { mileage: vehicle.mileage, date: vehicle.mileageDate };
  for (const e of services) {
    if (e.vehicleId !== vehicle.id || e.mileage === null) continue;
    if (e.mileage > best.mileage || (e.mileage === best.mileage && e.date > best.date)) {
      best = { mileage: e.mileage, date: e.date };
    }
  }
  return best;
}

/** True when the mileage was last updated more than `maxDays` days ago (time to ask again). */
export function mileageIsStale(knownOn: IsoDay, today: IsoDay, maxDays = 30): boolean {
  return daysBetween(knownOn, today) > maxDays;
}

/** Maintenance entries of one vehicle, newest first (same day: highest mileage first). */
export function history(vehicleId: number, services: readonly ServiceEntry[]): ServiceEntry[] {
  return services
    .filter((s) => s.vehicleId === vehicleId)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.mileage ?? -1) - (a.mileage ?? -1) || b.id - a.id);
}
