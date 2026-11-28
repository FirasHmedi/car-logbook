import { useMemo } from 'react';

import { dayFromDate } from '@/lib/dates';
import { currentMileage } from '@/lib/logbook';
import { dueList } from '@/lib/reminders';

import { useStore } from './store';

/** One vehicle with its current mileage and its reminders sorted by urgency. */
export function useVehicle(id: number) {
  const store = useStore();
  const today = dayFromDate(new Date());
  return useMemo(() => {
    const vehicle = store.vehicles.find((v) => v.id === id);
    if (!vehicle) return null;
    const services = store.services.filter((s) => s.vehicleId === id);
    const fuel = store.fuel.filter((f) => f.vehicleId === id);
    const reminders = store.reminders.filter((r) => r.vehicleId === id);
    const now = currentMileage(vehicle, services, fuel);
    return {
      vehicle,
      services,
      fuel,
      reminders,
      mileage: now.mileage,
      mileageDate: now.date,
      due: dueList(reminders, services, now.mileage, today, vehicle.units),
      today,
    };
  }, [store.vehicles, store.services, store.fuel, store.reminders, id, today]);
}
