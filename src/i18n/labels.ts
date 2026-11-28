import { formatDay, formatNumber } from '@/lib/format';
import { itemName } from '@/lib/labels';
import type { ServiceType } from '@/lib/logbook';
import type { Due } from '@/lib/reminders';
import { distanceUnit, type UnitSystem } from '@/lib/units';

import { locale, t } from './index';

export function typeName(type: ServiceType): string {
  return t(`type_${type}`);
}

export function nameOf(item: { type: ServiceType; label: string }): string {
  return itemName(item, typeName);
}

/** "45,000 km" / "45 000 km" */
export function formatDistance(value: number, units: UnitSystem): string {
  return `${formatNumber(Math.round(value), locale, 0)}\u00a0${distanceUnit(units)}`;
}

function daysText(days: number): string {
  if (days === 0) return t('dueToday');
  if (days < 0) return days === -1 ? t('lateDay') : t('lateDays', { days: -days });
  return days === 1 ? t('leftDay') : t('leftDays', { days });
}

function distanceText(distance: number, units: UnitSystem): string {
  if (distance < 0) return t('lateDistance', { distance: formatDistance(-distance, units) });
  return t('leftDistance', { distance: formatDistance(distance, units) });
}

/** What is left before the due date or mileage: the one that comes first when both are set. */
export function remainingText(due: Due, units: UnitSystem): string {
  const parts: string[] = [];
  if (due.daysLeft !== null && due.first !== 'distance') parts.push(daysText(due.daysLeft));
  if (due.distanceLeft !== null && due.first !== 'date') parts.push(distanceText(due.distanceLeft, units));
  return parts.join(' · ');
}

/** Both remaining amounts, for the vehicle screen. */
export function remainingFull(due: Due, units: UnitSystem): string {
  const parts: string[] = [];
  if (due.daysLeft !== null) parts.push(daysText(due.daysLeft));
  if (due.distanceLeft !== null) parts.push(distanceText(due.distanceLeft, units));
  return parts.join(' · ');
}

/** "By 10 Jan 2027 or at 55,000 km" */
export function targetText(due: Due, units: UnitSystem): string {
  const date = due.dueDate ? formatDay(due.dueDate, locale) : null;
  const distance = due.dueMileage !== null ? formatDistance(due.dueMileage, units) : null;
  if (date && distance) return t('dueBoth', { date, distance });
  if (date) return t('dueDateOnly', { date });
  if (distance) return t('dueDistanceOnly', { distance });
  return t('dueUnknown');
}
