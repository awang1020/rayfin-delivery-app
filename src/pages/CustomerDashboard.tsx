import { useCallback, useEffect, useState } from 'react';

import { AppShell } from '@/components/AppShell';
import { DeliveryCard } from '@/components/DeliveryCard';
import { useAuth } from '@/hooks/AuthContext';
import { listDeliveriesForCustomer } from '@/services/deliveryService';
import type { DeliveryRecord } from '@/services/deliveryTypes';

export function CustomerDashboard() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<DeliveryRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!user?.email) return;
    setError(null);
    setDeliveries(null);
    listDeliveriesForCustomer(user.email)
      .then(setDeliveries)
      .catch((e) =>
        setError(e instanceof Error ? e.message : 'Could not load deliveries.')
      );
  }, [user]);

  useEffect(load, [load]);

  const awaiting =
    deliveries?.filter(
      (d) => d.status === 'delivered' || d.status === 'resolving'
    ) ?? [];
  const others =
    deliveries?.filter(
      (d) => d.status !== 'delivered' && d.status !== 'resolving'
    ) ?? [];

  return (
    <AppShell>
      <div className="mb-5">
        <h1 className="text-xl font-bold tracking-tight">My orders</h1>
        <p className="text-sm text-gray-500">
          Confirm receipt or report a problem with your deliveries.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {deliveries === null && !error && (
        <p className="py-12 text-center text-sm text-gray-400">Loading…</p>
      )}

      {deliveries && deliveries.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-12 text-center text-gray-500">
          No deliveries addressed to {user?.email}.
        </div>
      )}

      {awaiting.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Needs your confirmation
          </h2>
          <div className="space-y-3">
            {awaiting.map((delivery) => (
              <DeliveryCard
                key={delivery.id}
                delivery={delivery}
                to={`/customer/${delivery.id}`}
                cta={delivery.status === 'resolving' ? 'Re-confirm' : 'Confirm'}
              />
            ))}
          </div>
        </div>
      )}

      {others.length > 0 && (
        <div>
          {awaiting.length > 0 && (
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              All orders
            </h2>
          )}
          <div className="space-y-3">
            {others.map((delivery) => (
              <DeliveryCard
                key={delivery.id}
                delivery={delivery}
                to={`/customer/${delivery.id}`}
              />
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
