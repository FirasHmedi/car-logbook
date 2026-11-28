import type { IsoDay } from '@/lib/dates';
import type { FuelEntry, ServiceEntry, Vehicle } from '@/lib/logbook';
import type { Reminder } from '@/lib/reminders';

export type VehicleInput = Omit<Vehicle, 'id'>;
export type ServiceInput = Omit<ServiceEntry, 'id'>;
export type FuelInput = Omit<FuelEntry, 'id'>;
export type ReminderInput = Omit<Reminder, 'id' | 'notificationId' | 'notifiedFor'>;

export interface Snapshot {
  vehicles: Vehicle[];
  services: ServiceEntry[];
  fuel: FuelEntry[];
  reminders: Reminder[];
}

export const EMPTY_SNAPSHOT: Snapshot = { vehicles: [], services: [], fuel: [], reminders: [] };

/** Storage used by the app: SQLite on the phone, memory on the web preview. */
export interface Repo {
  readonly persistent: boolean;
  load(): Promise<Snapshot>;
  addVehicle(input: VehicleInput): Promise<number>;
  updateVehicle(id: number, input: VehicleInput): Promise<void>;
  setMileage(id: number, mileage: number, date: IsoDay): Promise<void>;
  deleteVehicle(id: number): Promise<void>;
  addService(input: ServiceInput): Promise<number>;
  updateService(id: number, input: ServiceInput): Promise<void>;
  deleteService(id: number): Promise<void>;
  addFuel(input: FuelInput): Promise<number>;
  updateFuel(id: number, input: FuelInput): Promise<void>;
  deleteFuel(id: number): Promise<void>;
  addReminder(input: ReminderInput): Promise<number>;
  updateReminder(id: number, input: ReminderInput): Promise<void>;
  deleteReminder(id: number): Promise<void>;
  setReminderNotification(id: number, notificationId: string | null, notifiedFor: IsoDay | null): Promise<void>;
}
