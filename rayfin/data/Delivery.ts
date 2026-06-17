import {
  authenticated,
  date,
  entity,
  int,
  many,
  set,
  text,
  uuid,
} from '@microsoft/rayfin-core';

import { DeliveryItem } from './DeliveryItem.js';
import { DeliveryPhoto } from './DeliveryPhoto.js';

/**
 * A single delivery handled by a Zava driver.
 *
 * Row-level access is granted to either the driver who created it
 * (`claims.sub === driver_id`) or the customer it is addressed to
 * (`claims.email === customer_email`). This lets the driver log the
 * delivery and the customer confirm receipt without a shared owner.
 */
@entity()
@authenticated('*', {
  policy: (claims, item) =>
    claims.sub.eq(item.driver_id).or(claims.email.eq(item.customer_email)),
})
export class Delivery {
  @uuid() id!: string;

  /** Human-friendly tracking reference, e.g. ZAVA-7F3A. */
  @text({ max: 40 }) reference!: string;

  @text({ max: 120 }) customerName!: string;

  /** Lower-cased recipient email. Drives customer-side row access. */
  @text({ max: 255 }) customer_email!: string;

  @text({ max: 300 }) address!: string;

  /** Free-form delivery instructions / driver notes. */
  @text({ max: 600, optional: true }) notes?: string;

  @set(
    'pending',
    'out_for_delivery',
    'delivered',
    'confirmed',
    'disputed',
    'resolving'
  )
  status!:
    | 'pending'
    | 'out_for_delivery'
    | 'delivered'
    | 'confirmed'
    | 'disputed'
    | 'resolving';

  /** Driver identity, sourced from `claims.sub`. */
  @text({ max: 255 }) driver_id!: string;

  @text({ max: 120 }) driverName!: string;

  @date() createdAt!: Date;

  @date({ optional: true }) deliveredAt?: Date;

  @date({ optional: true }) confirmedAt?: Date;

  /** Name of the person who received the delivery (set by the customer). */
  @text({ max: 120, optional: true }) recipientName?: string;

  /** Note left by the customer when confirming or disputing. */
  @text({ max: 600, optional: true }) customerNote?: string;

  /** Customer satisfaction rating, 1–5. */
  @int({ optional: true }) rating?: number;

  /** Driver's explanation of how a reported issue was addressed. */
  @text({ max: 600, optional: true }) resolutionNote?: string;

  /** When the driver re-sent the delivery for customer re-confirmation. */
  @date({ optional: true }) resolvedAt?: Date;

  @many(() => DeliveryItem) items?: DeliveryItem[];

  @many(() => DeliveryPhoto) photos?: DeliveryPhoto[];
}
