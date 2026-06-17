import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { AppShell } from '@/components/AppShell';
import { DeliveryDetailView } from '@/components/DeliveryDetail';
import { PhotoInput } from '@/components/PhotoInput';
import { StarRating } from '@/components/StarRating';
import {
  confirmReceipt,
  disputeDelivery,
  getDeliveryDetail,
} from '@/services/deliveryService';
import type { DeliveryRecord, DraftPhoto } from '@/services/deliveryTypes';

const inputClass =
  'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20';

type Mode = 'idle' | 'confirm' | 'dispute';

export function CustomerConfirmPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const [delivery, setDelivery] = useState<DeliveryRecord | null | undefined>(
    undefined
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>('idle');

  const [recipientName, setRecipientName] = useState('');
  const [rating, setRating] = useState(5);
  const [note, setNote] = useState('');
  const [issueNote, setIssueNote] = useState('');
  const [issuePhotos, setIssuePhotos] = useState<DraftPhoto[]>([]);

  const load = useCallback(() => {
    setError(null);
    getDeliveryDetail(id)
      .then((d) => setDelivery(d))
      .catch((e) =>
        setError(e instanceof Error ? e.message : 'Could not load delivery.')
      );
  }, [id]);

  useEffect(load, [load]);

  const handleConfirm = async () => {
    if (!delivery) return;
    if (!recipientName.trim()) return setError('Please enter who received it.');
    setBusy(true);
    setError(null);
    try {
      await confirmReceipt(delivery.id, {
        recipientName,
        rating,
        note,
      });
      load();
      setMode('idle');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not confirm.');
    } finally {
      setBusy(false);
    }
  };

  const handleDispute = async () => {
    if (!delivery) return;
    if (!issueNote.trim()) return setError('Please describe the problem.');
    setBusy(true);
    setError(null);
    try {
      await disputeDelivery(
        delivery.id,
        issueNote,
        {
          driverId: delivery.driverId,
          customerEmail: delivery.customerEmail,
        },
        issuePhotos[0]
      );
      load();
      setMode('idle');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not report the issue.');
    } finally {
      setBusy(false);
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

  const isResolving = delivery.status === 'resolving';
  const canRespond = delivery.status === 'delivered' || isResolving;

  return (
    <AppShell>
      <div className="mb-5 flex items-center gap-3">
        <button
          onClick={() => navigate('/customer')}
          className="text-sm text-gray-500 hover:text-gray-800"
        >
          ← Back
        </button>
        <h1 className="text-xl font-bold tracking-tight">Order</h1>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <DeliveryDetailView delivery={delivery} />

      {delivery.status === 'disputed' && (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-sm text-rose-700">
          Your issue was reported. The driver is reviewing it and will re-send
          the delivery for your confirmation.
        </p>
      )}

      {isResolving && mode === 'idle' && (
        <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-800">
          <p className="font-semibold">The driver addressed your issue.</p>
          {delivery.resolutionNote && (
            <p className="mt-1 italic text-indigo-700">
              “{delivery.resolutionNote}”
            </p>
          )}
          <p className="mt-2 text-indigo-700">
            Please review the updated delivery and validate it, or let us know
            it&apos;s still not resolved.
          </p>
        </div>
      )}

      {!canRespond && delivery.status !== 'confirmed' && delivery.status !== 'disputed' && (
        <p className="mt-5 rounded-xl bg-blue-50 p-3 text-center text-sm text-blue-700">
          You can confirm receipt once the driver marks this as delivered.
        </p>
      )}

      {canRespond && mode === 'idle' && (
        <div className="mt-5 flex gap-3">
          <button
            onClick={() => {
              setMode('confirm');
              setError(null);
            }}
            className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            {isResolving ? 'Confirm & validate' : 'Confirm receipt'}
          </button>
          <button
            onClick={() => {
              setMode('dispute');
              setError(null);
            }}
            className="flex-1 rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50"
          >
            {isResolving ? 'Still not resolved' : 'Report a problem'}
          </button>
        </div>
      )}

      {canRespond && mode === 'confirm' && (
        <div className="mt-5 space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-700">
            {isResolving ? 'Validate delivery' : 'Confirm receipt'}
          </h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Received by
            </label>
            <input
              className={inputClass}
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Rate this delivery
            </label>
            <StarRating value={rating} onChange={setRating} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Note (optional)
            </label>
            <textarea
              className={inputClass}
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Everything looked great!"
            />
          </div>
          <div className="flex gap-2">
            <button
              disabled={busy}
              onClick={handleConfirm}
              className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {busy
                ? 'Confirming…'
                : isResolving
                  ? 'Confirm & validate'
                  : 'Confirm receipt'}
            </button>
            <button
              onClick={() => setMode('idle')}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {canRespond && mode === 'dispute' && (
        <div className="mt-5 space-y-4 rounded-2xl border border-rose-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-700">
            {isResolving ? 'Still not resolved' : 'Report a problem'}
          </h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              What went wrong?
            </label>
            <textarea
              className={inputClass}
              rows={3}
              value={issueNote}
              onChange={(e) => setIssueNote(e.target.value)}
              placeholder="Item was damaged on arrival…"
            />
          </div>
          <PhotoInput
            photos={issuePhotos}
            onChange={setIssuePhotos}
            kind="issue"
            label="Add a photo of the issue (optional)"
            max={1}
          />
          <div className="flex gap-2">
            <button
              disabled={busy}
              onClick={handleDispute}
              className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
            >
              {busy ? 'Submitting…' : 'Submit report'}
            </button>
            <button
              onClick={() => setMode('idle')}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
