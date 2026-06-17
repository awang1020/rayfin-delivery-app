import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { AppShell } from '@/components/AppShell';
import { DeliveryDetailView } from '@/components/DeliveryDetail';
import { PhotoInput } from '@/components/PhotoInput';
import {
  CONDITION_META,
  ITEM_CONDITIONS,
  type DraftItem,
  type DraftPhoto,
  type ItemCondition,
} from '@/services/deliveryTypes';
import {
  addItem,
  addPhoto,
  deleteDelivery,
  getDeliveryDetail,
  markDelivered,
  markOutForDelivery,
  resolveDispute,
} from '@/services/deliveryService';
import type { DeliveryRecord } from '@/services/deliveryTypes';

const inputClass =
  'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20';

export function DriverDeliveryDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const [delivery, setDelivery] = useState<DeliveryRecord | null | undefined>(
    undefined
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setError(null);
    getDeliveryDetail(id)
      .then((d) => setDelivery(d))
      .catch((e) =>
        setError(e instanceof Error ? e.message : 'Could not load delivery.')
      );
  }, [id]);

  useEffect(load, [load]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteDelivery(id);
      navigate('/driver');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not delete the delivery.'
      );
      setDeleting(false);
    }
  };

  if (delivery === undefined) {
    return (
      <AppShell>
        <p className="py-12 text-center text-sm text-gray-400">Loading…</p>
      </AppShell>
    );
  }

  if (delivery === null) {
    return (
      <AppShell>
        <p className="py-12 text-center text-sm text-gray-500">
          Delivery not found.
        </p>
      </AppShell>
    );
  }

  const context = {
    driverId: delivery.driverId,
    customerEmail: delivery.customerEmail,
  };
  const editable = delivery.status !== 'confirmed';

  return (
    <AppShell>
      <div className="mb-5 flex items-center gap-3">
        <button
          onClick={() => navigate('/driver')}
          className="text-sm text-gray-500 hover:text-gray-800"
        >
          ← Back
        </button>
        <h1 className="text-xl font-bold tracking-tight">Delivery</h1>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <DeliveryDetailView delivery={delivery} />

      {(delivery.status === 'pending' ||
        delivery.status === 'out_for_delivery') && (
        <div className="mt-5 flex gap-3">
          {delivery.status === 'pending' && (
            <button
              disabled={busy}
              onClick={() => run(() => markOutForDelivery(delivery.id))}
              className="flex-1 rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-white hover:bg-amber-400 disabled:opacity-50"
            >
              Out for delivery
            </button>
          )}
          <button
            disabled={busy}
            onClick={() => run(() => markDelivered(delivery.id))}
            className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            Mark delivered
          </button>
        </div>
      )}

      {delivery.status === 'disputed' && (
        <ResolveIssuePanel
          disabled={busy}
          customerNote={delivery.customerNote}
          onResolve={(note, photo) =>
            run(() => resolveDispute(delivery.id, note, context, photo))
          }
        />
      )}

      {delivery.status === 'resolving' && (
        <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-center text-sm text-indigo-700">
          Re-sent to the customer for confirmation. Waiting for them to validate
          the delivery.
        </div>
      )}

      {editable && (
        <div className="mt-5 space-y-5">
          <AddItemPanel
            disabled={busy}
            onAdd={(item) => run(() => addItem(delivery.id, item, context))}
          />
          <AddPhotosPanel
            disabled={busy}
            onAdd={(photos) =>
              run(async () => {
                for (const photo of photos) {
                  await addPhoto(delivery.id, photo, context);
                }
              })
            }
          />
        </div>
      )}

      <div className="mt-8 border-t border-gray-200 pt-5">
        {!confirmingDelete ? (
          <button
            onClick={() => setConfirmingDelete(true)}
            className="text-sm font-medium text-rose-600 hover:text-rose-700"
          >
            Delete delivery
          </button>
        ) : (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-medium text-rose-800">
              Delete this delivery permanently? Its items and photos will be
              removed too. This can&apos;t be undone.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
              <button
                disabled={deleting}
                onClick={() => setConfirmingDelete(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function AddItemPanel({
  onAdd,
  disabled,
}: {
  onAdd: (item: DraftItem) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState<ItemCondition>('good');
  const [notes, setNotes] = useState('');

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full rounded-xl border border-dashed border-gray-300 py-2.5 text-sm font-medium text-gray-500 hover:border-emerald-400 hover:text-emerald-600"
      >
        + Add an item
      </button>
    );
  }

  const submit = () => {
    if (!name.trim()) return;
    onAdd({ name, quantity, condition, notes: notes.trim() || undefined });
    setName('');
    setQuantity(1);
    setCondition('good');
    setNotes('');
    setOpen(false);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
      <div className="flex gap-2">
        <input
          className={`${inputClass} flex-1`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Item name"
        />
        <input
          className={`${inputClass} w-20`}
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
          aria-label="Quantity"
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {ITEM_CONDITIONS.map((c) => {
          const meta = CONDITION_META[c];
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCondition(c)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
                condition === c
                  ? meta.badge
                  : 'bg-white text-gray-500 ring-gray-200'
              }`}
            >
              <span aria-hidden>{meta.icon}</span>
              {meta.label}
            </button>
          );
        })}
      </div>
      {condition !== 'good' && (
        <input
          className={inputClass}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Condition note (optional)"
        />
      )}
      <div className="flex gap-2">
        <button
          disabled={disabled}
          onClick={submit}
          className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          Add item
        </button>
        <button
          onClick={() => setOpen(false)}
          className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function AddPhotosPanel({
  onAdd,
  disabled,
}: {
  onAdd: (photos: DraftPhoto[]) => void;
  disabled: boolean;
}) {
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);

  return (
    <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
      <PhotoInput
        photos={photos}
        onChange={setPhotos}
        kind="item"
        label="Add more photos"
        helper="Capture item condition or extra proof."
      />
      {photos.length > 0 && (
        <button
          disabled={disabled}
          onClick={() => {
            onAdd(photos);
            setPhotos([]);
          }}
          className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          Save {photos.length} photo{photos.length === 1 ? '' : 's'}
        </button>
      )}
    </div>
  );
}

function ResolveIssuePanel({
  customerNote,
  onResolve,
  disabled,
}: {
  customerNote?: string;
  onResolve: (note: string, photo?: DraftPhoto) => void;
  disabled: boolean;
}) {
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);

  const submit = () => {
    if (!note.trim()) return;
    onResolve(note, photos[0]);
  };

  return (
    <div className="mt-5 space-y-4 rounded-2xl border border-rose-200 bg-white p-5">
      <div>
        <h2 className="text-sm font-semibold text-rose-700">Reported issue</h2>
        <p className="mt-1 text-sm text-gray-700">
          {customerNote ||
            'The customer reported a problem with this delivery.'}
        </p>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-gray-600">
          How did you resolve it?
        </label>
        <textarea
          className={inputClass}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Replaced the damaged chair and re-delivered…"
        />
      </div>
      <PhotoInput
        photos={photos}
        onChange={setPhotos}
        kind="proof"
        label="Add updated proof (optional)"
        helper="Photograph the corrected delivery."
        max={2}
      />
      <button
        disabled={disabled}
        onClick={submit}
        className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
      >
        Resolve &amp; request re-confirmation
      </button>
    </div>
  );
}
