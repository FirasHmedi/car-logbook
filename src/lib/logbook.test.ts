import { currentMileage, history, mileageIsStale, yearlyCosts, type FuelEntry, type ServiceEntry } from './logbook';

const vehicle = { id: 1, mileage: 50000, mileageDate: '2026-03-01' };

function service(id: number, date: string, mileage: number | null, cost: number | null, vehicleId = 1): ServiceEntry {
  return { id, vehicleId, type: 'oil', label: '', date, mileage, cost, garage: '', notes: '' };
}
function fuel(id: number, date: string, mileage: number, cost: number | null, vehicleId = 1): FuelEntry {
  return { id, vehicleId, date, mileage, litres: 40, cost, full: true };
}

describe('currentMileage', () => {
  it('takes the highest mileage of the vehicle and its entries', () => {
    expect(
      currentMileage(
        vehicle,
        [service(1, '2026-04-01', 51200, null)],
        [fuel(2, '2026-05-01', 52000, null), fuel(3, '2026-06-01', 60000, null, 2)],
      ),
    ).toEqual({
      mileage: 52000,
      date: '2026-05-01',
    });
    expect(currentMileage(vehicle, [service(1, '2026-01-01', null, null)], [])).toEqual({ mileage: 50000, date: '2026-03-01' });
  });

  it('asks for the mileage again after 30 days', () => {
    expect(mileageIsStale('2026-03-01', '2026-03-31')).toBe(false);
    expect(mileageIsStale('2026-03-01', '2026-04-01')).toBe(true);
  });
});

describe('yearlyCosts', () => {
  it('adds services and fuel per calendar year, newest first', () => {
    const rows = yearlyCosts(
      [service(1, '2025-06-01', null, 189.9), service(2, '2026-02-01', null, 420), service(3, '2026-03-01', null, null)],
      [fuel(4, '2025-12-31', 1, 70.1), fuel(5, '2026-01-01', 2, 65.3), fuel(6, '2026-02-01', 3, 0.1 + 0.2)],
    );
    expect(rows).toEqual([
      { year: 2026, services: 420, fuel: 65.6, total: 485.6 },
      { year: 2025, services: 189.9, fuel: 70.1, total: 260 },
    ]);
    expect(yearlyCosts([], [])).toEqual([]);
  });
});

describe('history', () => {
  it('merges services and fill-ups of one vehicle, newest first', () => {
    const items = history(
      1,
      [service(1, '2026-02-01', 51000, null), service(2, '2026-03-01', 52000, null, 2)],
      [fuel(3, '2026-02-01', 51300, null), fuel(4, '2026-01-01', 50500, null)],
    );
    expect(items.map((i) => `${i.kind}${i.entry.id}`)).toEqual(['fuel3', 'service1', 'fuel4']);
  });
});
