import { Link } from 'react-router-dom';

import {
  formatTimestamp,
  type DeliveryRecord,
} from '@/services/deliveryTypes';

import { StatusBadge } from './Badges';

interface DeliveryCardProps {
  delivery: DeliveryRecord;
  to: string;
  /** Optional call-to-action label shown on the right (e.g. "Confirm"). */
  cta?: string;
}

/** Compact, tappable summary of a delivery used in the dashboards. */
export function DeliveryCard({ delivery, to, cta }: DeliveryCardProps) {
  const items = delivery.items ?? [];
  const thumbnail = delivery.photos?.[0];
  const itemSummary = items
    .map((item) =>
      item.quantity > 1 ? `${item.quantity}× ${item.name}` : item.name
    )
    .join(', ');

  return (
    <Link
      to={to}
      className="block rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        {thumbnail && (
          <img
            src={thumbnail.image}
            alt=""
            className="h-14 w-14 shrink-0 rounded-lg border border-gray-200 object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-emerald-700">
              {delivery.reference}
            </span>
            <StatusBadge status={delivery.status} />
          </div>
          <p className="mt-1 truncate font-medium text-gray-900">
            {delivery.customerName}
          </p>
          <p className="truncate text-sm text-gray-500">{delivery.address}</p>
          {items.length > 0 && (
            <p className="mt-1 truncate text-xs text-gray-400">
              {items.length} item{items.length === 1 ? '' : 's'} · {itemSummary}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-gray-400">
            {formatTimestamp(delivery.createdAt)}
          </p>
          {cta && (
            <span className="mt-2 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {cta} →
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
