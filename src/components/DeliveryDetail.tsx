import {
  formatTimestamp,
  type DeliveryPhotoRecord,
  type DeliveryRecord,
} from '@/services/deliveryTypes';

import { ConditionBadge, StatusBadge } from './Badges';
import { StarRating } from './StarRating';

const PHOTO_GROUPS: { kind: DeliveryPhotoRecord['kind']; title: string }[] = [
  { kind: 'proof', title: 'Proof of delivery' },
  { kind: 'item', title: 'Item photos' },
  { kind: 'issue', title: 'Reported issues' },
];

function InfoRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-medium text-gray-900">{value}</span>
    </div>
  );
}

/** Read-only presentation of a delivery, its items, photos and feedback. */
export function DeliveryDetailView({
  delivery,
}: {
  delivery: DeliveryRecord;
}) {
  const items = delivery.items ?? [];
  const photos = delivery.photos ?? [];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-sm font-semibold text-emerald-700">
            {delivery.reference}
          </span>
          <StatusBadge status={delivery.status} />
        </div>
        <div className="divide-y divide-gray-100">
          <InfoRow label="Customer" value={delivery.customerName} />
          <InfoRow label="Email" value={delivery.customerEmail} />
          <InfoRow label="Address" value={delivery.address} />
          <InfoRow label="Instructions" value={delivery.notes} />
          <InfoRow label="Driver" value={delivery.driverName} />
          <InfoRow label="Logged" value={formatTimestamp(delivery.createdAt)} />
          <InfoRow
            label="Delivered"
            value={formatTimestamp(delivery.deliveredAt)}
          />
          <InfoRow
            label="Re-sent for review"
            value={formatTimestamp(delivery.resolvedAt)}
          />
          <InfoRow
            label="Confirmed"
            value={formatTimestamp(delivery.confirmedAt)}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">
          Items ({items.length})
        </h2>
        {items.length === 0 ? (
          <p className="text-sm text-gray-400">No items recorded.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">
                    {item.quantity} × {item.name}
                  </p>
                  {item.notes && (
                    <p className="text-xs text-gray-500">{item.notes}</p>
                  )}
                </div>
                <ConditionBadge condition={item.condition} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {photos.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          {PHOTO_GROUPS.map(({ kind, title }) => {
            const group = photos.filter((p) => p.kind === kind);
            if (group.length === 0) return null;
            return (
              <div key={kind}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {title}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {group.map((photo) => (
                    <a
                      key={photo.id}
                      href={photo.image}
                      target="_blank"
                      rel="noreferrer"
                      className="block h-24 w-24 overflow-hidden rounded-lg border border-gray-200"
                    >
                      <img
                        src={photo.image}
                        alt={photo.caption ?? title}
                        className="h-full w-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {(delivery.status === 'confirmed' ||
        delivery.status === 'disputed' ||
        delivery.status === 'resolving') && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">
            Feedback &amp; resolution
          </h2>
          <div className="divide-y divide-gray-100">
            <InfoRow label="Received by" value={delivery.recipientName} />
            {typeof delivery.rating === 'number' && (
              <div className="flex items-center justify-between py-1.5 text-sm">
                <span className="text-gray-500">Rating</span>
                <StarRating value={delivery.rating} size="sm" />
              </div>
            )}
            <InfoRow label="Customer note" value={delivery.customerNote} />
            <InfoRow
              label="Driver resolution"
              value={delivery.resolutionNote}
            />
          </div>
        </section>
      )}
    </div>
  );
}
