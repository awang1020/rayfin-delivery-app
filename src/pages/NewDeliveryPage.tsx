import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AppShell } from '@/components/AppShell';
import { PhotoInput } from '@/components/PhotoInput';
import { useAuth } from '@/hooks/AuthContext';
import { createDelivery } from '@/services/deliveryService';
import {
  CONDITION_META,
  ITEM_CONDITIONS,
  type DraftItem,
  type DraftPhoto,
  type ItemCondition,
} from '@/services/deliveryTypes';

const fieldClass =
  'rounded-xl border border-gray-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20';

const inputClass = `w-full ${fieldClass}`;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emptyItem(): DraftItem {
  return { name: '', quantity: 1, condition: 'good' };
}

export function NewDeliveryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DraftItem[]>([emptyItem()]);
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const [dispatchNow, setDispatchNow] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const updateItem = (index: number, patch: Partial<DraftItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  };

  const addItemRow = () => setItems((prev) => [...prev, emptyItem()]);
  const removeItemRow = (index: number) =>
    setItems((prev) =>
      prev.length === 1 ? prev : prev.filter((_, i) => i !== index)
    );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!user) return;
    if (!customerName.trim()) return setError('Customer name is required.');
    if (!EMAIL_RE.test(customerEmail.trim()))
      return setError('Enter a valid customer email.');
    if (!address.trim()) return setError('Delivery address is required.');

    const cleanItems = items
      .map((item) => ({ ...item, name: item.name.trim() }))
      .filter((item) => item.name.length > 0);
    if (cleanItems.length === 0)
      return setError('Add at least one item to the delivery.');

    setSaving(true);
    try {
      const id = await createDelivery(
        {
          customerName,
          customerEmail,
          address,
          notes,
          items: cleanItems,
          photos,
          dispatchNow,
        },
        { id: user.id, name: user.name }
      );
      navigate(`/driver/${id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save the delivery.'
      );
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-5 flex items-center gap-3">
        <button
          onClick={() => navigate('/driver')}
          className="text-sm text-gray-500 hover:text-gray-800"
        >
          ← Back
        </button>
        <h1 className="text-xl font-bold tracking-tight">New delivery</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-700">Recipient</h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Customer name
            </label>
            <input
              className={inputClass}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Jordan Avery"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-xs font-medium text-gray-600">
                Customer email
              </label>
              {user?.email && (
                <button
                  type="button"
                  onClick={() => setCustomerEmail(user.email)}
                  className="text-xs font-medium text-emerald-600 hover:underline"
                >
                  Use my email (demo)
                </button>
              )}
            </div>
            <input
              className={inputClass}
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="customer@example.com"
            />
            <p className="mt-1 text-[11px] text-gray-400">
              The customer signs in with this email to confirm receipt.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Delivery address
            </label>
            <textarea
              className={inputClass}
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 Market St, Apt 4B"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Delivery instructions (optional)
            </label>
            <input
              className={inputClass}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Leave at the front desk"
            />
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">Items</h2>
            <button
              type="button"
              onClick={addItemRow}
              className="text-xs font-semibold text-emerald-600 hover:underline"
            >
              + Add item
            </button>
          </div>

          {items.map((item, index) => (
            <div
              key={index}
              className="rounded-xl border border-gray-200 bg-gray-50 p-3"
            >
              <div className="flex gap-2">
                <input
                  className={`${fieldClass} min-w-0 flex-1`}
                  value={item.name}
                  onChange={(e) => updateItem(index, { name: e.target.value })}
                  placeholder="Item name"
                />
                <input
                  className={`${fieldClass} w-16 shrink-0 text-center`}
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) =>
                    updateItem(index, {
                      quantity: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  aria-label="Quantity"
                />
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItemRow(index)}
                    className="rounded-lg px-2 text-gray-400 hover:bg-gray-200 hover:text-rose-500"
                    aria-label="Remove item"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {ITEM_CONDITIONS.map((condition) => (
                  <ConditionChip
                    key={condition}
                    condition={condition}
                    active={item.condition === condition}
                    onClick={() => updateItem(index, { condition })}
                  />
                ))}
              </div>

              <textarea
                className={`${inputClass} mt-2 resize-y`}
                rows={3}
                maxLength={400}
                value={item.notes ?? ''}
                onChange={(e) => updateItem(index, { notes: e.target.value })}
                placeholder={
                  item.condition === 'good'
                    ? 'Add a description for this item (optional)'
                    : 'Describe the condition / damage (optional)'
                }
              />
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <PhotoInput
            photos={photos}
            onChange={setPhotos}
            kind="proof"
            label="Proof of delivery photos"
            helper="Snap the package at the door or with the recipient."
          />
        </section>

        <label className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4">
          <input
            type="checkbox"
            checked={dispatchNow}
            onChange={(e) => setDispatchNow(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm text-gray-700">
            Mark as out for delivery now
          </span>
        </label>

        {error && (
          <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-500 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Create delivery'}
        </button>
      </form>
    </AppShell>
  );
}

function ConditionChip({
  condition,
  active,
  onClick,
}: {
  condition: ItemCondition;
  active: boolean;
  onClick: () => void;
}) {
  const meta = CONDITION_META[condition];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-all ${
        active
          ? `${meta.badge} scale-105`
          : 'bg-white text-gray-500 ring-gray-200 hover:bg-gray-50'
      }`}
    >
      <span aria-hidden>{meta.icon}</span>
      {meta.label}
    </button>
  );
}
