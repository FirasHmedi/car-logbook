/**
 * Distance and fuel units. Mileage is stored in the vehicle's own unit (km or miles);
 * fuel is always entered in litres.
 *   km    -> consumption in L/100 km
 *   mi_uk -> miles, consumption in UK miles per gallon (imperial gallon)
 *   mi_us -> miles, consumption in US miles per gallon
 */
export const UNIT_SYSTEMS = ['km', 'mi_uk', 'mi_us'] as const;
export type UnitSystem = (typeof UNIT_SYSTEMS)[number];

export const KM_PER_MILE = 1.609344;
export const LITRES_PER_UK_GALLON = 4.54609;
export const LITRES_PER_US_GALLON = 3.785411784;

export function isUnitSystem(value: string): value is UnitSystem {
  return (UNIT_SYSTEMS as readonly string[]).includes(value);
}

export function distanceUnit(units: UnitSystem): 'km' | 'mi' {
  return units === 'km' ? 'km' : 'mi';
}

export function kmToMiles(km: number): number {
  return km / KM_PER_MILE;
}

export function milesToKm(miles: number): number {
  return miles * KM_PER_MILE;
}

function litresPerGallon(units: 'mi_uk' | 'mi_us'): number {
  return units === 'mi_uk' ? LITRES_PER_UK_GALLON : LITRES_PER_US_GALLON;
}

/** L/100 km -> miles per gallon (UK or US). */
export function lPer100kmToMpg(lPer100km: number, units: 'mi_uk' | 'mi_us'): number {
  return (100 * litresPerGallon(units)) / (KM_PER_MILE * lPer100km);
}

/** Miles per gallon (UK or US) -> L/100 km. The formula is its own inverse. */
export function mpgToLPer100km(mpg: number, units: 'mi_uk' | 'mi_us'): number {
  return (100 * litresPerGallon(units)) / (KM_PER_MILE * mpg);
}

/**
 * Consumption for `litres` burnt over `distance` (in the vehicle's unit), in the vehicle's
 * consumption unit: L/100 km for km, mpg for miles. Null when the distance is not positive.
 */
export function consumptionIn(units: UnitSystem, litres: number, distance: number): number | null {
  if (!(distance > 0) || !(litres > 0)) return null;
  if (units === 'km') return (litres / distance) * 100;
  return distance / (litres / litresPerGallon(units));
}

/** Label of the consumption unit. */
export function consumptionUnit(units: UnitSystem): string {
  if (units === 'km') return 'L/100\u00a0km';
  return units === 'mi_uk' ? 'mpg (UK)' : 'mpg (US)';
}

/** Distance considered "soon" for a reminder: 1 000 km or 600 miles. */
export function soonDistance(units: UnitSystem): number {
  return units === 'km' ? 1000 : 600;
}
