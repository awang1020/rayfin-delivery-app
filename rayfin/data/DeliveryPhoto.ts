import {
  authenticated,
  date,
  entity,
  one,
  set,
  text,
  uuid,
} from '@microsoft/rayfin-core';

import { Delivery } from './Delivery.js';

/**
 * A photo attached to a {@link Delivery}. Drivers add `proof` (package at
 * the door) and `item` (condition) shots; customers can add an `issue`
 * photo when disputing.
 *
 * The image is a compressed JPEG data URL. Storage is kept inside the data
 * layer (the blob storage service is not enabled), so images are compressed
 * client-side to stay within the text column limit.
 */
@entity()
@authenticated('*', {
  policy: (claims, item) =>
    claims.sub.eq(item.driver_id).or(claims.email.eq(item.customer_email)),
})
export class DeliveryPhoto {
  @uuid() id!: string;

  @uuid() delivery_id!: string;

  @one(() => Delivery, { optional: true }) delivery?: Delivery;

  /** Compressed JPEG `data:` URL (kept under the NVARCHAR limit). */
  @text({ max: 4000 }) image!: string;

  @set('proof', 'item', 'issue')
  kind!: 'proof' | 'item' | 'issue';

  @text({ max: 160, optional: true }) caption?: string;

  @date() createdAt!: Date;

  /** Denormalized from the parent delivery for row-level access. */
  @text({ max: 255 }) driver_id!: string;

  /** Denormalized from the parent delivery for row-level access. */
  @text({ max: 255 }) customer_email!: string;
}
