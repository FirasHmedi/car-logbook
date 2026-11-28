import { daysBetween, type IsoDay, yearOf } from './dates';
import type { UnitSystem } from './units';

export const SERVICE_TYPES = ['oil', 'tyres', 'brakes', 'inspection', 'battery', 'other'] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export function isServiceType(value: string): value is ServiceType {
  return (SERVICE_TYPES as readonly string[]).includes(value);
}

export interface Vehicle {
  id: number;
  name: string;
  plate: string | null;
  units: UnitSystem;
  /** Last mileage typed by the user, and the day it was typed. */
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
  garage: string;
  notes: string;
}

export interface FuelEntry {
  id: number;
  vehicleId: number;
  date: IsoDay;
  mileage: number;
  litres: number;
  /** Total price paid for the fill-up. */
  cost: number | null;
  /** Tank filled to the top: consumption is measured between two full fill-ups. */
  full: boolean;
}

/**
 * Current mileage of a vehicle: the highest of the mileage typed by the user and the
 * mileages of its log entries, with the day it was known.
 */
export function currentMileage(
  vehicle: Pick<Vehicle, 'id' | 'mileage' | 'mileageDate'>,
  services: readonly Pick<ServiceEntry, 'vehicleId' | 'mileage' | 'date'>[],
  fuel: readonly Pick<FuelEntry, 'vehicleId' | 'mileage' | 'date'>[],
): { mileage: number; date: IsoDay } {
  let best = { mileage: vehicle.mileage, date: vehicle.mileageDate };
  for (const e of [...services, ...fuel]) {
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

export interface YearCost {
  year: number;
  services: number;
  fuel: number;
  total: number;
}

/** Money spent per calendar year (services and fuel), most recent year first. Years with no cost are left out. */
export function yearlyCosts(
  services: readonly Pick<ServiceEntry, 'date' | 'cost'>[],
  fuel: readonly Pick<FuelEntry, 'date' | 'cost'>[],
): YearCost[] {
  const byYear = new Map<number, YearCost>();
  const get = (year: number) => {
    let row = byYear.get(year);
    if (!row) {
      row = { year, services: 0, fuel: 0, total: 0 };
      byYear.set(year, row);
    }
    return row;
  };
  for (const s of services) {
    if (s.cost === null || !(s.cost > 0)) continue;
    const row = get(yearOf(s.date));
    row.services += s.cost;
    row.total += s.cost;
  }
  for (const f of fuel) {
    if (f.cost === null || !(f.cost > 0)) continue;
    const row = get(yearOf(f.date));
    row.fuel += f.cost;
    row.total += f.cost;
  }
  return [...byYear.values()]
    .sort((a, b) => b.year - a.year)
    .map((r) => ({
      ...r,
      services: round2(r.services),
      fuel: round2(r.fuel),
      total: round2(r.total),
    }));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export type HistoryItem = { kind: 'service'; entry: ServiceEntry } | { kind: 'fuel'; entry: FuelEntry };

/** Services and fill-ups of one vehicle, newest first (same day: highest mileage first). */
export function history(vehicleId: number, services: readonly ServiceEntry[], fuel: readonly FuelEntry[]): HistoryItem[] {
  const items: HistoryItem[] = [
    ...services.filter((s) => s.vehicleId === vehicleId).map((entry) => ({ kind: 'service' as const, entry })),
    ...fuel.filter((f) => f.vehicleId === vehicleId).map((entry) => ({ kind: 'fuel' as const, entry })),
  ];
  return items.sort(
    (a, b) => b.entry.date.localeCompare(a.entry.date) || (b.entry.mileage ?? -1) - (a.entry.mileage ?? -1) || b.entry.id - a.entry.id,
  );
}
