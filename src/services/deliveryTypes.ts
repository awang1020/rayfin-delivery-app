/**
 * UI-facing types and display metadata for the Zava delivery app.
 *
 * These DTOs intentionally use camelCase and `string` dates so the React
 * layer never has to deal with the raw snake_case / `Date`-typed entity
 * shapes returned by the Rayfin client.
 */

export type DeliveryStatus =
  | 'pending'
  | 'out_for_delivery'
  | 'delivered'
  | 'confirmed'
  | 'disputed'
  | 'resolving';

export type ItemCondition = 'good' | 'damaged' | 'missing' | 'partial';

export type PhotoKind = 'proof' | 'item' | 'issue';

export interface DeliveryItemRecord {
  id: string;
  name: string;
  quantity: number;
  condition: ItemCondition;
  notes?: string;
}

export interface DeliveryPhotoRecord {
  id: string;
  image: string;
  kind: PhotoKind;
  caption?: string;
  createdAt: string;
}

export interface DeliveryRecord {
  id: string;
  reference: string;
  customerName: string;
  customerEmail: string;
  address: string;
  notes?: string;
  status: DeliveryStatus;
  driverId: string;
  driverName: string;
  createdAt: string;
  deliveredAt?: string;
  confirmedAt?: string;
  recipientName?: string;
  customerNote?: string;
  rating?: number;
  resolutionNote?: string;
  resolvedAt?: string;
  items?: DeliveryItemRecord[];
  photos?: DeliveryPhotoRecord[];
}

export interface DraftItem {
  name: string;
  quantity: number;
  condition: ItemCondition;
  notes?: string;
}

export interface DraftPhoto {
  image: string;
  kind: PhotoKind;
  caption?: string;
}

export interface StatusMeta {
  label: string;
  /** Tailwind classes for a pill/badge. */
  badge: string;
  /** Short helper sentence describing the state. */
  hint: string;
}

export const STATUS_META: Record<DeliveryStatus, StatusMeta> = {
  pending: {
    label: 'Pending',
    badge: 'bg-gray-100 text-gray-700 ring-gray-200',
    hint: 'Logged and waiting to go out for delivery.',
  },
  out_for_delivery: {
    label: 'Out for delivery',
    badge: 'bg-amber-100 text-amber-800 ring-amber-200',
    hint: 'On the way to the customer.',
  },
  delivered: {
    label: 'Delivered',
    badge: 'bg-blue-100 text-blue-800 ring-blue-200',
    hint: 'Dropped off — awaiting customer confirmation.',
  },
  confirmed: {
    label: 'Confirmed',
    badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    hint: 'Customer confirmed receipt.',
  },
  disputed: {
    label: 'Issue reported',
    badge: 'bg-rose-100 text-rose-800 ring-rose-200',
    hint: 'Customer reported a problem — the driver needs to follow up.',
  },
  resolving: {
    label: 'Re-confirmation',
    badge: 'bg-indigo-100 text-indigo-800 ring-indigo-200',
    hint: 'Issue addressed — awaiting customer re-confirmation.',
  },
};

export interface ConditionMeta {
  label: string;
  badge: string;
  icon: string;
}

export const CONDITION_META: Record<ItemCondition, ConditionMeta> = {
  good: {
    label: 'Good',
    badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    icon: '✓',
  },
  damaged: {
    label: 'Damaged',
    badge: 'bg-rose-100 text-rose-800 ring-rose-200',
    icon: '⚠',
  },
  missing: {
    label: 'Missing',
    badge: 'bg-gray-200 text-gray-700 ring-gray-300',
    icon: '∅',
  },
  partial: {
    label: 'Partial',
    badge: 'bg-amber-100 text-amber-800 ring-amber-200',
    icon: '◧',
  },
};

export const ITEM_CONDITIONS: ItemCondition[] = [
  'good',
  'damaged',
  'missing',
  'partial',
];

/** Generate a short, human-friendly tracking reference, e.g. ZAVA-7F3A9C. */
export function generateReference(): string {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ZAVA-${suffix}`;
}

/** Format an ISO timestamp for display; returns '' for missing values. */
export function formatTimestamp(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
