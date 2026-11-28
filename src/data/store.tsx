import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { IsoDay } from '@/lib/dates';
import { updateWidgets } from '@/widget/update';

import { cancelNotification, syncNotifications } from './notifications';
import { repo } from './repo';
import { EMPTY_SNAPSHOT, type FuelInput, type ReminderInput, type ServiceInput, type Snapshot, type VehicleInput } from './types';

interface Store extends Snapshot {
  ready: boolean;
  persistent: boolean;
  addVehicle(input: VehicleInput): Promise<number>;
  updateVehicle(id: number, input: VehicleInput): Promise<void>;
  setMileage(id: number, mileage: number, date: IsoDay): Promise<void>;
  deleteVehicle(id: number): Promise<void>;
  addService(input: ServiceInput): Promise<void>;
  updateService(id: number, input: ServiceInput): Promise<void>;
  deleteService(id: number): Promise<void>;
  addFuel(input: FuelInput): Promise<void>;
  updateFuel(id: number, input: FuelInput): Promise<void>;
  deleteFuel(id: number): Promise<void>;
  addReminder(input: ReminderInput): Promise<void>;
  updateReminder(id: number, input: ReminderInput): Promise<void>;
  deleteReminder(id: number): Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

/** Loads the data, keeps notifications in line with the due dates, and redraws the widget. */
async function loadAndSync(): Promise<Snapshot> {
  let snapshot = await repo.load();
  try {
    if (await syncNotifications(snapshot, repo)) snapshot = await repo.load();
  } catch {
    // notifications are a bonus: never block the app
  }
  updateWidgets(snapshot);
  return snapshot;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY_SNAPSHOT);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    setSnapshot(await loadAndSync());
    setReady(true);
  }, []);

  useEffect(() => {
    let alive = true;
    loadAndSync()
      .then((loaded) => {
        if (alive) setSnapshot(loaded);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo<Store>(() => {
    const run =
      <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
      async (...args: A): Promise<R> => {
        const result = await fn(...args);
        await reload();
        return result;
      };
    return {
      ...snapshot,
      ready,
      persistent: repo.persistent,
      addVehicle: run(repo.addVehicle),
      updateVehicle: run(repo.updateVehicle),
      setMileage: run(repo.setMileage),
      deleteVehicle: run(async (id: number) => {
        for (const r of snapshot.reminders) if (r.vehicleId === id) await cancelNotification(r.notificationId);
        await repo.deleteVehicle(id);
      }),
      addService: run(async (input: ServiceInput) => {
        await repo.addService(input);
      }),
      updateService: run(repo.updateService),
      deleteService: run(repo.deleteService),
      addFuel: run(async (input: FuelInput) => {
        await repo.addFuel(input);
      }),
      updateFuel: run(repo.updateFuel),
      deleteFuel: run(repo.deleteFuel),
      addReminder: run(async (input: ReminderInput) => {
        await repo.addReminder(input);
      }),
      updateReminder: run(repo.updateReminder),
      deleteReminder: run(async (id: number) => {
        await cancelNotification(snapshot.reminders.find((r) => r.id === id)?.notificationId ?? null);
        await repo.deleteReminder(id);
      }),
    };
  }, [snapshot, ready, reload]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
