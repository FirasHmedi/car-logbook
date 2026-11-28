import { currentMileage, history, mileageIsStale, type ServiceEntry } from './logbook';

const vehicle = { id: 1, mileage: 50000, mileageDate: '2026-03-01' };

function service(id: number, date: string, mileage: number | null, vehicleId = 1): ServiceEntry {
  return { id, vehicleId, type: 'oil', label: '', date, mileage, cost: null, notes: '' };
}

describe('currentMileage', () => {
  it('takes the highest mileage of the vehicle and its entries', () => {
    expect(currentMileage(vehicle, [service(1, '2026-04-01', 51200), service(2, '2026-06-01', 60000, 2)])).toEqual({
      mileage: 51200,
      date: '2026-04-01',
    });
    expect(currentMileage(vehicle, [service(1, '2026-01-01', null), service(2, '2025-01-01', 40000)])).toEqual({
      mileage: 50000,
      date: '2026-03-01',
    });
  });

  it('asks for the mileage again after 30 days', () => {
    expect(mileageIsStale('2026-03-01', '2026-03-31')).toBe(false);
    expect(mileageIsStale('2026-03-01', '2026-04-01')).toBe(true);
  });
});

describe('history', () => {
  it('lists the entries of one vehicle, newest first', () => {
    const items = history(1, [
      service(1, '2026-02-01', 51000),
      service(2, '2026-03-01', 52000, 2),
      service(3, '2026-02-01', 51300),
      service(4, '2026-01-01', 50500),
    ]);
    expect(items.map((i) => i.id)).toEqual([3, 1, 4]);
  });
});
