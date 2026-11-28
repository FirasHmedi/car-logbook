import type { Snapshot } from '@/data/types';

export const widgetsAvailable = false;

export function updateWidgets(_snapshot: Snapshot): void {}

export async function pinWidget(): Promise<boolean> {
  return false;
}
