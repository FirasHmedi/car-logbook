import type { Snapshot } from '@/data/types';
import { dayFromDate } from '@/lib/dates';
import { selectWidgetRows } from '@/lib/widget';

import { NextServiceWidget } from './NextServiceWidget';

export function renderNextService(snapshot: Snapshot) {
  const rows = selectWidgetRows(snapshot.vehicles, snapshot.reminders, snapshot.services, snapshot.fuel, dayFromDate(new Date()));
  return {
    light: <NextServiceWidget rows={rows} theme="light" />,
    dark: <NextServiceWidget rows={rows} theme="dark" />,
  };
}
