import {
  CONDITION_META,
  STATUS_META,
  type DeliveryStatus,
  type ItemCondition,
} from '@/services/deliveryTypes';

export function StatusBadge({ status }: { status: DeliveryStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badge}`}
    >
      {meta.label}
    </span>
  );
}

export function ConditionBadge({ condition }: { condition: ItemCondition }) {
  const meta = CONDITION_META[condition];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badge}`}
    >
      <span aria-hidden>{meta.icon}</span>
      {meta.label}
    </span>
  );
}
