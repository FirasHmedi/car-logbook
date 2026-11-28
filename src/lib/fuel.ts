import type { IsoDay } from './dates';
import type { FuelEntry } from './logbook';
import { consumptionIn, type UnitSystem } from './units';

export interface FuelSegment {
  /** The full fill-up that closes the segment. */
  toId: number;
  fromMileage: number;
  toMileage: number;
  fromDate: IsoDay;
  toDate: IsoDay;
  distance: number;
  /** Litres put in after the first full fill-up, up to and including the closing one. */
  litres: number;
  /** In the vehicle's consumption unit (L/100 km or mpg). */
  consumption: number;
}

function byMileage(a: FuelEntry, b: FuelEntry): number {
  return a.mileage - b.mileage || a.date.localeCompare(b.date) || a.id - b.id;
}

/**
 * Consumption between full fill-ups ("full tank to full tank"). Between two full fill-ups, the
 * fuel burnt is everything put in after the first one, partial fill-ups included. Fill-ups
 * before the first full one cannot be measured and are ignored.
 */
export function fuelSegments(fills: readonly FuelEntry[], units: UnitSystem): FuelSegment[] {
  const sorted = [...fills].sort(byMileage);
  const segments: FuelSegment[] = [];
  let start: FuelEntry | null = null;
  let litres = 0;
  for (const f of sorted) {
    if (start === null) {
      if (f.full) start = f;
      continue;
    }
    litres += f.litres;
    if (!f.full) continue;
    const distance = f.mileage - start.mileage;
    const consumption = consumptionIn(units, litres, distance);
    if (consumption !== null) {
      segments.push({
        toId: f.id,
        fromMileage: start.mileage,
        toMileage: f.mileage,
        fromDate: start.date,
        toDate: f.date,
        distance,
        litres: Math.round(litres * 1000) / 1000,
        consumption,
      });
    }
    start = f;
    litres = 0;
  }
  return segments;
}

export interface FuelSummary {
  /** Last measured segment. */
  last: FuelSegment | null;
  /** Over all measured segments: total litres / total distance. */
  average: number | null;
  distance: number;
  litres: number;
}

export function fuelSummary(fills: readonly FuelEntry[], units: UnitSystem): FuelSummary {
  const segments = fuelSegments(fills, units);
  const distance = segments.reduce((sum, s) => sum + s.distance, 0);
  const litres = segments.reduce((sum, s) => sum + s.litres, 0);
  return {
    last: segments.length > 0 ? segments[segments.length - 1] : null,
    average: consumptionIn(units, litres, distance),
    distance,
    litres: Math.round(litres * 1000) / 1000,
  };
}

/** Price per litre of a fill-up, or null without a price. */
export function pricePerLitre(fill: Pick<FuelEntry, 'cost' | 'litres'>): number | null {
  if (fill.cost === null || !(fill.litres > 0)) return null;
  return fill.cost / fill.litres;
}
