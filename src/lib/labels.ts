import type { ServiceType } from './logbook';

/** Name shown for a service or reminder: the typed label for "other", else the translated type. */
export function itemName(item: { type: ServiceType; label: string }, typeName: (type: ServiceType) => string): string {
  if (item.type === 'other' && item.label.trim()) return item.label.trim();
  return typeName(item.type);
}
