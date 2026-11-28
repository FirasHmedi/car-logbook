import type { Vehicle } from './logbook';
import type { Reminder } from './reminders';
import { selectWidgetRows, vehicleLink } from './widget';

function vehicle(id: number, name: string, mileage: number): Vehicle {
  return { id, name, plate: null, units: 'km', mileage, mileageDate: '2026-06-01' };
}
function reminder(id: number, vehicleId: number, over: Partial<Reminder> = {}): Reminder {
  return {
    id,
    vehicleId,
    type: 'oil',
    label: '',
    everyMonths: 12,
    everyDistance: 15000,
    lastDate: '2026-01-01',
    lastMileage: 40000,
    notify: false,
    notificationId: null,
    notifiedFor: null,
    ...over,
  };
}

describe('selectWidgetRows', () => {
  const vehicles = [vehicle(1, 'Car', 45000), vehicle(2, 'Van', 54800), vehicle(3, 'Bike', 1000), vehicle(4, 'Old', 1)];

  it('shows the most urgent item of each vehicle, most urgent vehicle first', () => {
    const reminders = [reminder(1, 1), reminder(2, 1, { type: 'inspection', everyDistance: null, everyMonths: 6 }), reminder(3, 2)];
    const rows = selectWidgetRows(vehicles, reminders, [], [], '2026-06-20', 3);
    expect(rows.map((r) => [r.name, r.next?.reminder.id ?? null])).toEqual([
      ['Van', 3],
      ['Car', 2],
      ['Bike', null],
    ]);
    expect(rows[0].next?.due.status).toBe('soon');
  });

  it('uses the mileage of the latest entries and respects the maximum', () => {
    const rows = selectWidgetRows(
      [vehicle(1, 'Car', 45000)],
      [reminder(1, 1)],
      [],
      [{ id: 1, vehicleId: 1, date: '2026-06-10', mileage: 56000, litres: 40, cost: null, full: true }],
      '2026-06-20',
    );
    expect(rows[0].next?.due.status).toBe('overdue');
    expect(selectWidgetRows(vehicles, [], [], [], '2026-06-20', 0)).toEqual([]);
  });

  it('links to the vehicle screen', () => {
    expect(vehicleLink(7)).toBe('carlogbook://vehicle/7');
  });
});
