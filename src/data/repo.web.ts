/**
 * Web preview only: data lives in memory and starts with generic sample data, so the app can be
 * shown in a browser. The phone app uses SQLite (repo.ts).
 */
import { addDays, dayFromDate } from '@/lib/dates';
import type { FuelEntry, ServiceEntry, Vehicle } from '@/lib/logbook';
import type { Reminder } from '@/lib/reminders';

import type { Repo } from './types';

let vehicles: Vehicle[] = [];
let services: ServiceEntry[] = [];
let fuel: FuelEntry[] = [];
let reminders: Reminder[] = [];
let nextId = 1;

function seed() {
  const fr = typeof navigator !== 'undefined' && navigator.language.startsWith('fr');
  const today = dayFromDate(new Date());
  const car = nextId++;
  vehicles = [
    {
      id: car,
      name: fr ? 'Voiture familiale' : 'Family car',
      plate: 'AB-123-CD',
      units: 'km',
      mileage: 48200,
      mileageDate: addDays(today, -3),
    },
  ];
  services = [
    { id: nextId++, vehicleId: car, type: 'oil', label: '', date: addDays(today, -300), mileage: 36400, cost: 89.9, garage: '', notes: '' },
    {
      id: nextId++,
      vehicleId: car,
      type: 'tyres',
      label: '',
      date: addDays(today, -120),
      mileage: 44100,
      cost: 420,
      garage: '',
      notes: '',
    },
  ];
  fuel = [
    { id: nextId++, vehicleId: car, date: addDays(today, -40), mileage: 46500, litres: 42, cost: 75.6, full: true },
    { id: nextId++, vehicleId: car, date: addDays(today, -20), mileage: 47300, litres: 46.4, cost: 82.1, full: true },
    { id: nextId++, vehicleId: car, date: addDays(today, -3), mileage: 48200, litres: 55.8, cost: 99.3, full: true },
  ];
  reminders = [
    {
      id: nextId++,
      vehicleId: car,
      type: 'oil',
      label: '',
      everyMonths: 12,
      everyDistance: 15000,
      lastDate: addDays(today, -300),
      lastMileage: 36400,
      notify: false,
      notificationId: null,
      notifiedFor: null,
    },
    {
      id: nextId++,
      vehicleId: car,
      type: 'inspection',
      label: '',
      everyMonths: 24,
      everyDistance: null,
      lastDate: addDays(today, -700),
      lastMileage: null,
      notify: false,
      notificationId: null,
      notifiedFor: null,
    },
  ];
}
seed();

function replace<T extends { id: number }>(list: T[], id: number, patch: Partial<T>): T[] {
  return list.map((x) => (x.id === id ? { ...x, ...patch } : x));
}

export const repo: Repo = {
  persistent: false,
  async load() {
    return { vehicles: [...vehicles], services: [...services], fuel: [...fuel], reminders: [...reminders] };
  },
  async addVehicle(input) {
    const id = nextId++;
    vehicles.push({ id, ...input });
    return id;
  },
  async updateVehicle(id, input) {
    vehicles = replace(vehicles, id, input);
  },
  async setMileage(id, mileage, mileageDate) {
    vehicles = replace(vehicles, id, { mileage, mileageDate });
  },
  async deleteVehicle(id) {
    vehicles = vehicles.filter((v) => v.id !== id);
    services = services.filter((s) => s.vehicleId !== id);
    fuel = fuel.filter((f) => f.vehicleId !== id);
    reminders = reminders.filter((r) => r.vehicleId !== id);
  },
  async addService(input) {
    const id = nextId++;
    services.push({ id, ...input });
    return id;
  },
  async updateService(id, input) {
    services = replace(services, id, input);
  },
  async deleteService(id) {
    services = services.filter((s) => s.id !== id);
  },
  async addFuel(input) {
    const id = nextId++;
    fuel.push({ id, ...input });
    return id;
  },
  async updateFuel(id, input) {
    fuel = replace(fuel, id, input);
  },
  async deleteFuel(id) {
    fuel = fuel.filter((f) => f.id !== id);
  },
  async addReminder(input) {
    const id = nextId++;
    reminders.push({ id, ...input, notificationId: null, notifiedFor: null });
    return id;
  },
  async updateReminder(id, input) {
    reminders = replace(reminders, id, input);
  },
  async deleteReminder(id) {
    reminders = reminders.filter((r) => r.id !== id);
  },
  async setReminderNotification(id, notificationId, notifiedFor) {
    reminders = replace(reminders, id, { notificationId, notifiedFor });
  },
};
