import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { AppShell } from '@/components/AppShell';
import { DeliveryCard } from '@/components/DeliveryCard';
import { useAuth } from '@/hooks/AuthContext';
import { listDeliveriesForDriver } from '@/services/deliveryService';
import type { DeliveryRecord } from '@/services/deliveryTypes';

type DeliveryFilter = 'all' | 'active' | 'awaiting' | 'confirmed';

const FILTER_LABELS: Record<DeliveryFilter, string> = {
  all: 'All',
  active: 'Active',
  awaiting: 'Awaiting confirm',
  confirmed: 'Confirmed',
};

function matchesFilter(
  delivery: DeliveryRecord,
  filter: DeliveryFilter
): boolean {
  switch (filter) {
    case 'active':
      return (
        delivery.status === 'pending' ||
        delivery.status === 'out_for_delivery'
      );
    case 'awaiting':
      return delivery.status === 'delivered';
    case 'confirmed':
      return delivery.status === 'confirmed';
    default:
      return true;
  }
}

function Stat({
  label,
  value,
  selected,
  onClick,
}: {
  label: string;
  value: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-xl border px-4 py-3 text-center transition-colors ${
        selected
          ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500'
          : 'border-gray-200 bg-white hover:bg-gray-50'
      }`}
    >
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </button>
  );
}

export function DriverDashboard() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<DeliveryRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<DeliveryFilter>('all');

  const load = useCallback(() => {
    if (!user) return;
    setError(null);
    setDeliveries(null);
    listDeliveriesForDriver(user.id)
      .then(setDeliveries)
      .catch((e) =>
        setError(e instanceof Error ? e.message : 'Could not load deliveries.')
      );
  }, [user]);

  useEffect(load, [load]);

  const counts = {
    active: deliveries?.filter((d) => matchesFilter(d, 'active')).length ?? 0,
    awaiting:
      deliveries?.filter((d) => matchesFilter(d, 'awaiting')).length ?? 0,
    confirmed:
      deliveries?.filter((d) => matchesFilter(d, 'confirmed')).length ?? 0,
  };
  const disputed = deliveries?.filter((d) => d.status === 'disputed') ?? [];

  const toggle = (next: DeliveryFilter) =>
    setFilter((current) => (current === next ? 'all' : next));

  const visible = deliveries?.filter((d) => matchesFilter(d, filter)) ?? [];

  return (
    <AppShell>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">My deliveries</h1>
          <p className="text-sm text-gray-500">
            Log a drop-off with photos and item conditions.
          </p>
        </div>
        <Link
          to="/driver/new"
          className="rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gray-700"
        >
          + New
        </Link>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat
          label="Active"
          value={counts.active}
          selected={filter === 'active'}
          onClick={() => toggle('active')}
        />
        <Stat
          label="Awaiting confirm"
          value={counts.awaiting}
          selected={filter === 'awaiting'}
          onClick={() => toggle('awaiting')}
        />
        <Stat
          label="Confirmed"
          value={counts.confirmed}
          selected={filter === 'confirmed'}
          onClick={() => toggle('confirmed')}
        />
      </div>

      {filter !== 'all' && (
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-gray-500">
            Showing{' '}
            <span className="font-medium text-gray-700">
              {FILTER_LABELS[filter]}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="font-medium text-emerald-600 hover:underline"
          >
            Show all
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {disputed.length > 0 && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <span className="font-semibold">{disputed.length}</span> deliver
          {disputed.length === 1 ? 'y needs' : 'ies need'} your attention — a
          customer reported a problem. Open it to resolve and request
          re-confirmation.
        </div>
      )}

      {deliveries === null && !error && (
        <p className="py-12 text-center text-sm text-gray-400">Loading…</p>
      )}

      {deliveries && deliveries.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-12 text-center">
          <p className="text-gray-500">No deliveries yet.</p>
          <Link
            to="/driver/new"
            className="mt-3 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Log your first delivery
          </Link>
        </div>
      )}

      {deliveries && deliveries.length > 0 && visible.length > 0 && (
        <div className="space-y-3">
          {visible.map((delivery) => (
            <DeliveryCard
              key={delivery.id}
              delivery={delivery}
              to={`/driver/${delivery.id}`}
            />
          ))}
        </div>
      )}

      {deliveries && deliveries.length > 0 && visible.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-10 text-center text-sm text-gray-400">
          No deliveries in “{FILTER_LABELS[filter]}”.
        </div>
      )}
    </AppShell>
  );
}
