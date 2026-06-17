/**
 * Data-access layer for deliveries. Wraps the typed Rayfin GraphQL client
 * and maps raw entity rows to the camelCase DTOs used by the UI.
 */

import type { DeliverySchema } from '../../rayfin/data/schema';

import {
  type DeliveryItemRecord,
  type DeliveryPhotoRecord,
  type DeliveryRecord,
  type DeliveryStatus,
  type DraftItem,
  type DraftPhoto,
  type ItemCondition,
  type PhotoKind,
  generateReference,
} from './deliveryTypes';
import { getRayfinClient } from './rayfinClient';

type DeliveryRow = DeliverySchema['Delivery'];
type ItemRow = DeliverySchema['DeliveryItem'];
type PhotoRow = DeliverySchema['DeliveryPhoto'];

/** Identity of whoever is acting (driver or customer) on a record. */
export interface ActorContext {
  driverId: string;
  customerEmail: string;
}

export interface NewDeliveryInput {
  customerName: string;
  customerEmail: string;
  address: string;
  notes?: string;
  items: DraftItem[];
  photos: DraftPhoto[];
  dispatchNow: boolean;
}

export interface ConfirmReceiptInput {
  recipientName: string;
  note?: string;
  rating?: number;
}

const DELIVERY_FIELDS = [
  'id',
  'reference',
  'customerName',
  'customer_email',
  'address',
  'notes',
  'status',
  'driver_id',
  'driverName',
  'createdAt',
  'deliveredAt',
  'confirmedAt',
  'recipientName',
  'customerNote',
  'rating',
  'resolutionNote',
  'resolvedAt',
] as const;

const ITEM_FIELDS = ['id', 'name', 'quantity', 'condition', 'notes'] as const;

const PHOTO_FIELDS = [
  'id',
  'image',
  'kind',
  'caption',
  'createdAt',
] as const;

const ITEM_PREVIEW_FIELDS = [
  'id',
  'delivery_id',
  'name',
  'quantity',
  'condition',
  'notes',
] as const;

const PHOTO_PREVIEW_FIELDS = [
  'id',
  'delivery_id',
  'image',
  'kind',
  'caption',
  'createdAt',
] as const;

function asString(value: unknown): string {
  if (value == null) return '';
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function asOptString(value: unknown): string | undefined {
  const str = asString(value);
  return str === '' ? undefined : str;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function mapDelivery(row: DeliveryRow): DeliveryRecord {
  return {
    id: asString(row.id),
    reference: asString(row.reference),
    customerName: asString(row.customerName),
    customerEmail: asString(row.customer_email),
    address: asString(row.address),
    notes: asOptString(row.notes),
    status: (asString(row.status) || 'pending') as DeliveryStatus,
    driverId: asString(row.driver_id),
    driverName: asString(row.driverName),
    createdAt: asString(row.createdAt),
    deliveredAt: asOptString(row.deliveredAt),
    confirmedAt: asOptString(row.confirmedAt),
    recipientName: asOptString(row.recipientName),
    customerNote: asOptString(row.customerNote),
    rating: typeof row.rating === 'number' ? row.rating : undefined,
    resolutionNote: asOptString(row.resolutionNote),
    resolvedAt: asOptString(row.resolvedAt),
  };
}

function mapItem(row: ItemRow): DeliveryItemRecord {
  return {
    id: asString(row.id),
    name: asString(row.name),
    quantity: typeof row.quantity === 'number' ? row.quantity : 0,
    condition: (asString(row.condition) || 'good') as ItemCondition,
    notes: asOptString(row.notes),
  };
}

function mapPhoto(row: PhotoRow): DeliveryPhotoRecord {
  return {
    id: asString(row.id),
    image: asString(row.image),
    kind: (asString(row.kind) || 'proof') as PhotoKind,
    caption: asOptString(row.caption),
    createdAt: asString(row.createdAt),
  };
}

/**
 * Fetch items and a thumbnail photo for a set of deliveries in two batched
 * queries and attach them, so list/card views can show an item summary and a
 * miniature without an extra request per delivery.
 */
async function attachPreviews(
  deliveries: DeliveryRecord[]
): Promise<DeliveryRecord[]> {
  if (deliveries.length === 0) return deliveries;

  const ids = deliveries.map((d) => d.id);
  const client = getRayfinClient();

  const [itemRows, photoRows] = await Promise.all([
    client.data.DeliveryItem.select(ITEM_PREVIEW_FIELDS)
      .where({ delivery_id: { in: ids } })
      .execute(),
    client.data.DeliveryPhoto.select(PHOTO_PREVIEW_FIELDS)
      .where({ delivery_id: { in: ids } })
      .orderBy({ createdAt: 'asc' })
      .execute(),
  ]);

  const itemsByDelivery = new Map<string, DeliveryItemRecord[]>();
  for (const row of itemRows) {
    const key = asString(row.delivery_id);
    const list = itemsByDelivery.get(key) ?? [];
    list.push(mapItem(row));
    itemsByDelivery.set(key, list);
  }

  // Keep only the first photo per delivery as a lightweight thumbnail.
  const thumbByDelivery = new Map<string, DeliveryPhotoRecord>();
  for (const row of photoRows) {
    const key = asString(row.delivery_id);
    if (!thumbByDelivery.has(key)) thumbByDelivery.set(key, mapPhoto(row));
  }

  return deliveries.map((delivery) => {
    const thumb = thumbByDelivery.get(delivery.id);
    return {
      ...delivery,
      items: itemsByDelivery.get(delivery.id) ?? [],
      photos: thumb ? [thumb] : [],
    };
  });
}

/** Deliveries created by the given driver, newest first. */
export async function listDeliveriesForDriver(
  driverId: string
): Promise<DeliveryRecord[]> {
  const rows = await getRayfinClient()
    .data.Delivery.select(DELIVERY_FIELDS)
    .where({ driver_id: { eq: driverId } })
    .orderBy({ createdAt: 'desc' })
    .execute();
  return attachPreviews(rows.map(mapDelivery));
}

/** Deliveries addressed to the given customer email, newest first. */
export async function listDeliveriesForCustomer(
  email: string
): Promise<DeliveryRecord[]> {
  const rows = await getRayfinClient()
    .data.Delivery.select(DELIVERY_FIELDS)
    .where({ customer_email: { eq: normalizeEmail(email) } })
    .orderBy({ createdAt: 'desc' })
    .execute();
  return rows.map(mapDelivery);
}

/** A single delivery with its items and photos, or `null` if not found. */
export async function getDeliveryDetail(
  id: string
): Promise<DeliveryRecord | null> {
  const client = getRayfinClient();
  const rows = await client.data.Delivery.select(DELIVERY_FIELDS)
    .where({ id: { eq: id } })
    .execute();
  const row = rows[0];
  if (!row) return null;

  const [items, photos] = await Promise.all([
    client.data.DeliveryItem.select(ITEM_FIELDS)
      .where({ delivery_id: { eq: id } })
      .execute(),
    client.data.DeliveryPhoto.select(PHOTO_FIELDS)
      .where({ delivery_id: { eq: id } })
      .orderBy({ createdAt: 'asc' })
      .execute(),
  ]);

  return {
    ...mapDelivery(row),
    items: items.map(mapItem),
    photos: photos.map(mapPhoto),
  };
}

/** Create a delivery plus its items and proof photos. Returns the new id. */
export async function createDelivery(
  input: NewDeliveryInput,
  driver: { id: string; name: string }
): Promise<string> {
  const client = getRayfinClient();
  const customerEmail = normalizeEmail(input.customerEmail);

  const created = await client.data.Delivery.create({
    reference: generateReference(),
    customerName: input.customerName.trim(),
    customer_email: customerEmail,
    address: input.address.trim(),
    notes: input.notes?.trim() || undefined,
    status: input.dispatchNow ? 'out_for_delivery' : 'pending',
    driver_id: driver.id,
    driverName: driver.name,
    createdAt: new Date(),
  });

  const deliveryId = asString(created.id);
  const context: ActorContext = { driverId: driver.id, customerEmail };

  for (const item of input.items) {
    await addItem(deliveryId, item, context);
  }
  for (const photo of input.photos) {
    await addPhoto(deliveryId, photo, context);
  }

  return deliveryId;
}

/** Add a single line item to an existing delivery. */
export async function addItem(
  deliveryId: string,
  item: DraftItem,
  context: ActorContext
): Promise<void> {
  await getRayfinClient().data.DeliveryItem.create({
    delivery_id: deliveryId,
    name: item.name.trim(),
    quantity: item.quantity,
    condition: item.condition,
    notes: item.notes?.trim() || undefined,
    driver_id: context.driverId,
    customer_email: context.customerEmail,
  });
}

/** Attach a photo to an existing delivery. */
export async function addPhoto(
  deliveryId: string,
  photo: DraftPhoto,
  context: ActorContext
): Promise<void> {
  await getRayfinClient().data.DeliveryPhoto.create({
    delivery_id: deliveryId,
    image: photo.image,
    kind: photo.kind,
    caption: photo.caption?.trim() || undefined,
    createdAt: new Date(),
    driver_id: context.driverId,
    customer_email: context.customerEmail,
  });
}

async function setStatus(
  id: string,
  status: DeliveryStatus,
  patch: Record<string, unknown> = {}
): Promise<void> {
  await getRayfinClient().data.Delivery.update({ id }, { status, ...patch });
}

/** Driver marks the delivery as out for delivery. */
export async function markOutForDelivery(id: string): Promise<void> {
  await setStatus(id, 'out_for_delivery');
}

/** Driver marks the delivery as dropped off (awaiting customer confirmation). */
export async function markDelivered(id: string): Promise<void> {
  await setStatus(id, 'delivered', { deliveredAt: new Date() });
}

/** Customer confirms receipt of the delivery. */
export async function confirmReceipt(
  id: string,
  input: ConfirmReceiptInput
): Promise<void> {
  await setStatus(id, 'confirmed', {
    confirmedAt: new Date(),
    recipientName: input.recipientName.trim(),
    customerNote: input.note?.trim() || undefined,
    rating: input.rating,
  });
}

/** Customer reports a problem with the delivery. */
export async function disputeDelivery(
  id: string,
  note: string,
  context: ActorContext,
  issuePhoto?: DraftPhoto
): Promise<void> {
  if (issuePhoto) {
    await addPhoto(id, { ...issuePhoto, kind: 'issue' }, context);
  }
  await setStatus(id, 'disputed', {
    confirmedAt: new Date(),
    customerNote: note.trim(),
  });
}

/**
 * Driver addresses a reported issue and re-sends the delivery to the customer
 * for re-confirmation. Optionally attaches updated proof of delivery.
 */
export async function resolveDispute(
  id: string,
  resolutionNote: string,
  context: ActorContext,
  proofPhoto?: DraftPhoto
): Promise<void> {
  if (proofPhoto) {
    await addPhoto(id, { ...proofPhoto, kind: 'proof' }, context);
  }
  await setStatus(id, 'resolving', {
    resolutionNote: resolutionNote.trim(),
    resolvedAt: new Date(),
  });
}

/**
 * Permanently delete a delivery along with its items and photos. Children are
 * removed first so any foreign-key constraints are satisfied.
 */
export async function deleteDelivery(id: string): Promise<void> {
  const client = getRayfinClient();

  const [items, photos] = await Promise.all([
    client.data.DeliveryItem.select(ITEM_FIELDS)
      .where({ delivery_id: { eq: id } })
      .execute(),
    client.data.DeliveryPhoto.select(PHOTO_FIELDS)
      .where({ delivery_id: { eq: id } })
      .execute(),
  ]);

  await Promise.all([
    ...items.map((item) => client.data.DeliveryItem.delete({ id: item.id })),
    ...photos.map((photo) =>
      client.data.DeliveryPhoto.delete({ id: photo.id })
    ),
  ]);

  await client.data.Delivery.delete({ id });
}
