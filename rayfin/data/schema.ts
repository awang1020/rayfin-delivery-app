import { Delivery } from './Delivery.js';
import { DeliveryItem } from './DeliveryItem.js';
import { DeliveryPhoto } from './DeliveryPhoto.js';

/** Entity-name → class map used by the typed RayfinClient. */
export type DeliverySchema = {
  Delivery: Delivery;
  DeliveryItem: DeliveryItem;
  DeliveryPhoto: DeliveryPhoto;
};

/** Value-level registration consumed by the Rayfin CLI for schema generation. */
export const schema = [Delivery, DeliveryItem, DeliveryPhoto];
