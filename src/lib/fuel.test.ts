import { fuelSegments, fuelSummary, pricePerLitre } from './fuel';
import type { FuelEntry } from './logbook';

let nextId = 1;
function fill(date: string, mileage: number, litres: number, full = true, cost: number | null = null): FuelEntry {
  return { id: nextId++, vehicleId: 1, date, mileage, litres, cost, full };
}

describe('fuel consumption between full fill-ups', () => {
  it('measures from one full tank to the next', () => {
    const fills = [fill('2026-01-01', 10000, 40), fill('2026-01-15', 10600, 36), fill('2026-02-01', 11100, 32.5)];
    const segs = fuelSegments(fills, 'km');
    expect(segs).toHaveLength(2);
    expect(segs[0]).toMatchObject({ fromMileage: 10000, toMileage: 10600, distance: 600, litres: 36 });
    expect(segs[0].consumption).toBeCloseTo(6, 9);
    expect(segs[1].consumption).toBeCloseTo(6.5, 9);
  });

  it('adds partial fill-ups to the next full one', () => {
    const fills = [fill('2026-01-01', 20000, 45), fill('2026-01-08', 20300, 15, false), fill('2026-01-20', 20800, 33)];
    const segs = fuelSegments(fills, 'km');
    expect(segs).toHaveLength(1);
    expect(segs[0].litres).toBe(48);
    expect(segs[0].consumption).toBeCloseTo(6, 9);
  });

  it('ignores fill-ups before the first full one and sorts by mileage', () => {
    const fills = [fill('2026-03-10', 31000, 30), fill('2026-03-01', 30500, 20, false), fill('2026-03-20', 31400, 28)];
    const segs = fuelSegments(fills, 'km');
    expect(segs).toHaveLength(1);
    expect(segs[0].consumption).toBeCloseTo(7, 9);
  });

  it('gives no consumption with a single full fill-up', () => {
    expect(fuelSegments([fill('2026-01-01', 100, 40), fill('2026-01-05', 300, 10, false)], 'km')).toEqual([]);
    expect(fuelSummary([fill('2026-01-01', 100, 40)], 'km').average).toBeNull();
  });

  it('averages over the whole distance, in mpg for miles', () => {
    const fills = [fill('2026-01-01', 1000, 40), fill('2026-01-10', 1300, 30), fill('2026-01-20', 1500, 20)];
    const summary = fuelSummary(fills, 'mi_uk');
    expect(summary.distance).toBe(500);
    expect(summary.litres).toBe(50);
    expect(summary.average).toBeCloseTo(500 / (50 / 4.54609), 9);
    expect(summary.last?.toMileage).toBe(1500);
  });

  it('computes the price per litre', () => {
    expect(pricePerLitre({ cost: 72.5, litres: 40 })).toBeCloseTo(1.8125, 9);
    expect(pricePerLitre({ cost: null, litres: 40 })).toBeNull();
  });
});
