import * as SQLite from 'expo-sqlite';

import { isServiceType, type FuelEntry, type ServiceEntry, type Vehicle } from '@/lib/logbook';
import type { Reminder } from '@/lib/reminders';
import { isUnitSystem } from '@/lib/units';

import type { Repo } from './types';

const SCHEMA_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS vehicles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        plate TEXT,
        units TEXT NOT NULL,
        mileage REAL NOT NULL,
        mileage_date TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS services (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        label TEXT NOT NULL DEFAULT '',
        date TEXT NOT NULL,
        mileage REAL,
        cost REAL,
        garage TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX IF NOT EXISTS services_vehicle_date ON services(vehicle_id, date);
      CREATE TABLE IF NOT EXISTS fuel (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        mileage REAL NOT NULL,
        litres REAL NOT NULL,
        cost REAL,
        full INTEGER NOT NULL DEFAULT 1
      );
      CREATE INDEX IF NOT EXISTS fuel_vehicle_mileage ON fuel(vehicle_id, mileage);
      CREATE TABLE IF NOT EXISTS reminders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        label TEXT NOT NULL DEFAULT '',
        every_months INTEGER,
        every_distance REAL,
        last_date TEXT NOT NULL,
        last_mileage REAL,
        notify INTEGER NOT NULL DEFAULT 0,
        notification_id TEXT,
        notified_for TEXT
      );
    `);
  }
  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('carlogbook.db').then(async (db) => {
      await migrate(db);
      return db;
    });
  }
  return dbPromise;
}

interface VehicleRow {
  id: number;
  name: string;
  plate: string | null;
  units: string;
  mileage: number;
  mileage_date: string;
}

interface ServiceRow {
  id: number;
  vehicle_id: number;
  type: string;
  label: string;
  date: string;
  mileage: number | null;
  cost: number | null;
  garage: string;
  notes: string;
}

interface FuelRow {
  id: number;
  vehicle_id: number;
  date: string;
  mileage: number;
  litres: number;
  cost: number | null;
  full: number;
}

interface ReminderRow {
  id: number;
  vehicle_id: number;
  type: string;
  label: string;
  every_months: number | null;
  every_distance: number | null;
  last_date: string;
  last_mileage: number | null;
  notify: number;
  notification_id: string | null;
  notified_for: string | null;
}

export const repo: Repo = {
  persistent: true,

  async load() {
    const db = await getDb();
    const [vRows, sRows, fRows, rRows] = await Promise.all([
      db.getAllAsync<VehicleRow>('SELECT * FROM vehicles ORDER BY name COLLATE NOCASE, id'),
      db.getAllAsync<ServiceRow>('SELECT * FROM services ORDER BY date, id'),
      db.getAllAsync<FuelRow>('SELECT * FROM fuel ORDER BY date, mileage, id'),
      db.getAllAsync<ReminderRow>('SELECT * FROM reminders ORDER BY id'),
    ]);
    const vehicles: Vehicle[] = vRows.map((v) => ({
      id: v.id,
      name: v.name,
      plate: v.plate,
      units: isUnitSystem(v.units) ? v.units : 'km',
      mileage: v.mileage,
      mileageDate: v.mileage_date,
    }));
    const services: ServiceEntry[] = sRows.map((s) => ({
      id: s.id,
      vehicleId: s.vehicle_id,
      type: isServiceType(s.type) ? s.type : 'other',
      label: s.label,
      date: s.date,
      mileage: s.mileage,
      cost: s.cost,
      garage: s.garage,
      notes: s.notes,
    }));
    const fuel: FuelEntry[] = fRows.map((f) => ({
      id: f.id,
      vehicleId: f.vehicle_id,
      date: f.date,
      mileage: f.mileage,
      litres: f.litres,
      cost: f.cost,
      full: f.full === 1,
    }));
    const reminders: Reminder[] = rRows.map((r) => ({
      id: r.id,
      vehicleId: r.vehicle_id,
      type: isServiceType(r.type) ? r.type : 'other',
      label: r.label,
      everyMonths: r.every_months,
      everyDistance: r.every_distance,
      lastDate: r.last_date,
      lastMileage: r.last_mileage,
      notify: r.notify === 1,
      notificationId: r.notification_id,
      notifiedFor: r.notified_for,
    }));
    return { vehicles, services, fuel, reminders };
  },

  async addVehicle(v) {
    const db = await getDb();
    const res = await db.runAsync(
      'INSERT INTO vehicles (name, plate, units, mileage, mileage_date) VALUES (?, ?, ?, ?, ?)',
      v.name,
      v.plate,
      v.units,
      v.mileage,
      v.mileageDate,
    );
    return res.lastInsertRowId;
  },

  async updateVehicle(id, v) {
    const db = await getDb();
    await db.runAsync(
      'UPDATE vehicles SET name = ?, plate = ?, units = ?, mileage = ?, mileage_date = ? WHERE id = ?',
      v.name,
      v.plate,
      v.units,
      v.mileage,
      v.mileageDate,
      id,
    );
  },

  async setMileage(id, mileage, date) {
    const db = await getDb();
    await db.runAsync('UPDATE vehicles SET mileage = ?, mileage_date = ? WHERE id = ?', mileage, date, id);
  },

  async deleteVehicle(id) {
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM services WHERE vehicle_id = ?', id);
      await db.runAsync('DELETE FROM fuel WHERE vehicle_id = ?', id);
      await db.runAsync('DELETE FROM reminders WHERE vehicle_id = ?', id);
      await db.runAsync('DELETE FROM vehicles WHERE id = ?', id);
    });
  },

  async addService(s) {
    const db = await getDb();
    const res = await db.runAsync(
      'INSERT INTO services (vehicle_id, type, label, date, mileage, cost, garage, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      s.vehicleId,
      s.type,
      s.label,
      s.date,
      s.mileage,
      s.cost,
      s.garage,
      s.notes,
    );
    return res.lastInsertRowId;
  },

  async updateService(id, s) {
    const db = await getDb();
    await db.runAsync(
      'UPDATE services SET type = ?, label = ?, date = ?, mileage = ?, cost = ?, garage = ?, notes = ? WHERE id = ?',
      s.type,
      s.label,
      s.date,
      s.mileage,
      s.cost,
      s.garage,
      s.notes,
      id,
    );
  },

  async deleteService(id) {
    const db = await getDb();
    await db.runAsync('DELETE FROM services WHERE id = ?', id);
  },

  async addFuel(f) {
    const db = await getDb();
    const res = await db.runAsync(
      'INSERT INTO fuel (vehicle_id, date, mileage, litres, cost, full) VALUES (?, ?, ?, ?, ?, ?)',
      f.vehicleId,
      f.date,
      f.mileage,
      f.litres,
      f.cost,
      f.full ? 1 : 0,
    );
    return res.lastInsertRowId;
  },

  async updateFuel(id, f) {
    const db = await getDb();
    await db.runAsync(
      'UPDATE fuel SET date = ?, mileage = ?, litres = ?, cost = ?, full = ? WHERE id = ?',
      f.date,
      f.mileage,
      f.litres,
      f.cost,
      f.full ? 1 : 0,
      id,
    );
  },

  async deleteFuel(id) {
    const db = await getDb();
    await db.runAsync('DELETE FROM fuel WHERE id = ?', id);
  },

  async addReminder(r) {
    const db = await getDb();
    const res = await db.runAsync(
      'INSERT INTO reminders (vehicle_id, type, label, every_months, every_distance, last_date, last_mileage, notify) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      r.vehicleId,
      r.type,
      r.label,
      r.everyMonths,
      r.everyDistance,
      r.lastDate,
      r.lastMileage,
      r.notify ? 1 : 0,
    );
    return res.lastInsertRowId;
  },

  async updateReminder(id, r) {
    const db = await getDb();
    await db.runAsync(
      'UPDATE reminders SET type = ?, label = ?, every_months = ?, every_distance = ?, last_date = ?, last_mileage = ?, notify = ? WHERE id = ?',
      r.type,
      r.label,
      r.everyMonths,
      r.everyDistance,
      r.lastDate,
      r.lastMileage,
      r.notify ? 1 : 0,
      id,
    );
  },

  async deleteReminder(id) {
    const db = await getDb();
    await db.runAsync('DELETE FROM reminders WHERE id = ?', id);
  },

  async setReminderNotification(id, notificationId, notifiedFor) {
    const db = await getDb();
    await db.runAsync('UPDATE reminders SET notification_id = ?, notified_for = ? WHERE id = ?', notificationId, notifiedFor, id);
  },
};
