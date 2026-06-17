import {
  authenticated,
  entity,
  int,
  one,
  set,
  text,
  uuid,
} from '@microsoft/rayfin-core';

import { Delivery } from './Delivery.js';

/**
 * A line item within a {@link Delivery}, captured with the condition the
 * driver observed at hand-off (good / damaged / missing / partial).
 *
 * `driver_id` and `customer_email` are denormalized from the parent so the
 * same row-level policy (driver OR customer) applies to child rows.
 */
@entity()
@authenticated('*', {
  policy: (claims, item) =>
    claims.sub.eq(item.driver_id).or(claims.email.eq(item.customer_email)),
})
export class DeliveryItem {
  @uuid() id!: string;

  @uuid() delivery_id!: string;

  @one(() => Delivery, { optional: true }) delivery?: Delivery;

  @text({ max: 160 }) name!: string;

  @int() quantity!: number;

  @set('good', 'damaged', 'missing', 'partial')
  condition!: 'good' | 'damaged' | 'missing' | 'partial';

  /** Driver note describing the condition, e.g. "corner crushed". */
  @text({ max: 400, optional: true }) notes?: string;

  /** Denormalized from the parent delivery for row-level access. */
  @text({ max: 255 }) driver_id!: string;

  /** Denormalized from the parent delivery for row-level access. */
  @text({ max: 255 }) customer_email!: string;
}
