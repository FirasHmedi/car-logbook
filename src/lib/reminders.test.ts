import type { ServiceEntry } from './logbook';
import { computeDue, dueList, notificationChanges, type Reminder, reminderBase } from './reminders';

function reminder(over: Partial<Reminder> = {}): Reminder {
  return {
    id: 1,
    vehicleId: 1,
    type: 'oil',
    label: '',
    everyMonths: 12,
    everyDistance: 15000,
    lastDate: '2026-01-10',
    lastMileage: 40000,
    notify: false,
    notificationId: null,
    notifiedFor: null,
    ...over,
  };
}

let nextId = 1;
function service(over: Partial<ServiceEntry> = {}): ServiceEntry {
  return {
    id: nextId++,
    vehicleId: 1,
    type: 'oil',
    label: '',
    date: '2026-01-10',
    mileage: 40000,
    cost: null,
    notes: '',
    ...over,
  };
}

describe('computeDue: by date or by mileage, whichever comes first', () => {
  it('is ok when both are far away', () => {
    const due = computeDue(reminder(), [], 45000, '2026-06-01');
    expect(due).toMatchObject({ dueDate: '2027-01-10', dueMileage: 55000, distanceLeft: 10000, status: 'ok' });
    expect(due.daysLeft).toBe(223);
  });

  it('is overdue by mileage before the date', () => {
    const due = computeDue(reminder(), [], 55200, '2026-09-01');
    expect(due.status).toBe('overdue');
    expect(due.distanceLeft).toBe(-200);
    expect(due.first).toBe('distance');
  });

  it('is overdue by date even with few km driven', () => {
    const due = computeDue(reminder(), [], 41000, '2027-01-11');
    expect(due.status).toBe('overdue');
    expect(due.daysLeft).toBe(-1);
    expect(due.first).toBe('date');
  });

  it('is due soon within 30 days or 1 000 km', () => {
    expect(computeDue(reminder(), [], 45000, '2026-12-11').status).toBe('soon');
    expect(computeDue(reminder(), [], 54000, '2026-06-01').status).toBe('soon');
    expect(computeDue(reminder(), [], 53999, '2026-06-01').status).toBe('ok');
  });

  it('counts the due day and the exact due mileage as due soon, not overdue', () => {
    expect(computeDue(reminder(), [], 45000, '2027-01-10').status).toBe('soon');
    expect(computeDue(reminder(), [], 55000, '2026-06-01')).toMatchObject({ distanceLeft: 0, status: 'soon' });
    expect(computeDue(reminder(), [], 55001, '2026-06-01').status).toBe('overdue');
  });

  it('works with only a date or only a mileage', () => {
    const byDate = computeDue(reminder({ everyDistance: null, everyMonths: 24, type: 'inspection' }), [], 0, '2026-06-01');
    expect(byDate).toMatchObject({ dueDate: '2028-01-10', dueMileage: null, distanceLeft: null, first: null });
    const byKm = computeDue(reminder({ everyMonths: null, type: 'tyres', everyDistance: 40000 }), [], 70000, '2026-06-01');
    expect(byKm).toMatchObject({ dueDate: null, dueMileage: 80000, status: 'ok' });
  });

  it('starts again from the latest matching service', () => {
    const services = [
      service({ date: '2026-08-01', mileage: 52000 }),
      service({ date: '2026-09-01', mileage: 53000, type: 'brakes' }),
      service({ date: '2025-05-01', mileage: 30000 }),
      service({ date: '2026-10-01', mileage: 54000, vehicleId: 2 }),
    ];
    expect(reminderBase(reminder(), services)).toEqual({ date: '2026-08-01', mileage: 52000 });
    const due = computeDue(reminder(), services, 53000, '2026-09-15');
    expect(due).toMatchObject({ dueDate: '2027-08-01', dueMileage: 67000, status: 'ok' });
  });

  it('matches "other" services by their label', () => {
    const r = reminder({ type: 'other', label: 'Timing belt', everyMonths: 60, everyDistance: 120000 });
    const services = [
      service({ type: 'other', label: 'Wipers', date: '2026-05-01' }),
      service({ type: 'other', label: 'timing belt ', date: '2026-04-01', mileage: 45000 }),
    ];
    expect(reminderBase(r, services)).toEqual({ date: '2026-04-01', mileage: 45000 });
  });

  it('sorts the most urgent first', () => {
    const list = dueList(
      [
        reminder({ id: 1 }),
        reminder({ id: 2, type: 'inspection', everyDistance: null, everyMonths: 6 }),
        reminder({ id: 3, everyMonths: null, everyDistance: 100000 }),
      ],
      [],
      45000,
      '2026-07-15',
    );
    expect(list.map((x) => x.reminder.id)).toEqual([2, 1, 3]);
    expect(list[0].due.status).toBe('overdue');
  });
});

describe('notificationChanges', () => {
  const today = '2026-06-01';
  it('schedules a notification on the due date when asked', () => {
    expect(notificationChanges([{ reminder: reminder({ notify: true }), due: { dueDate: '2027-01-10' } }], today)).toEqual([
      { reminderId: 1, cancel: null, scheduleFor: '2027-01-10' },
    ]);
  });

  it('does nothing when the right one is already scheduled', () => {
    const r = reminder({ notify: true, notificationId: 'n1', notifiedFor: '2027-01-10' });
    expect(notificationChanges([{ reminder: r, due: { dueDate: '2027-01-10' } }], today)).toEqual([]);
  });

  it('moves it when the due date changed and cancels it when turned off or past', () => {
    const r = reminder({ notify: true, notificationId: 'n1', notifiedFor: '2027-01-10' });
    expect(notificationChanges([{ reminder: r, due: { dueDate: '2027-08-01' } }], today)).toEqual([
      { reminderId: 1, cancel: 'n1', scheduleFor: '2027-08-01' },
    ]);
    expect(notificationChanges([{ reminder: { ...r, notify: false }, due: { dueDate: '2027-01-10' } }], today)).toEqual([
      { reminderId: 1, cancel: 'n1', scheduleFor: null },
    ]);
    expect(notificationChanges([{ reminder: r, due: { dueDate: '2026-05-01' } }], today)).toEqual([
      { reminderId: 1, cancel: 'n1', scheduleFor: null },
    ]);
  });
});
