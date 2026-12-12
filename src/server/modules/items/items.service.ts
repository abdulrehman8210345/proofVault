import "server-only";

import { EvidenceEventType, ItemStatus } from "@/generated/prisma/enums";
import { REVIEW_CONFIDENCE_THRESHOLD } from "@/lib/constants";
import {
  computeReturnDeadline,
  computeWarrantyEndsAt,
  parseCalendarDate,
  shiftCalendarDays,
  toCalendarString,
} from "@/lib/deadlines";
import { getUserToday } from "@/server/modules/users/user-today";
import {
  createItemSchema,
  listItemsSchema,
  type CreateItemInput,
  type ListItemsInput,
  type UpdateItemInput,
} from "@/lib/validators/item.schema";
import { withTransaction, type DbClient } from "@/server/db/transaction";
import { NotFoundError } from "@/server/errors";
import {
  attachDocumentToItem,
  findDocumentForUser,
  markItemDocumentsReviewed,
} from "@/server/modules/documents/documents.repository";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";
import { listClaimsForItem } from "@/server/modules/claims/claims.repository";
import { cancelForItem, scheduleForItem } from "@/server/modules/reminders/reminders.service";
import { findRemindersForItem } from "@/server/modules/reminders/reminders.repository";
import { enforceRateLimit } from "@/server/security/rate-limit";

import { isSameProduct } from "./item-matching";
import {
  buildItemDrafts,
  ITEM_SOURCE_KINDS,
  readReceiptExtraction,
  type ItemDraft,
  type StoredReceiptExtraction,
} from "./items.extraction";
import {
  createItem,
  findItemForUser,
  findItemIdsByPrimaryDocument,
  findItemWithDocuments,
  findMatchCandidates,
  listItemsForUser,
  updateItemFields,
} from "./items.repository";

const MATCH_WINDOW_DAYS = 2;
const CURRENCY_CODE = /^[A-Z]{3}$/;

export type CreateItemsResult = {
  itemIds: string[];
  createdCount: number;
};

const NO_ITEMS: CreateItemsResult = { itemIds: [], createdCount: 0 };

function readCurrency(currency: string | null): string | undefined {
  const code = currency?.toUpperCase();
  return code && CURRENCY_CODE.test(code) ? code : undefined;
}

function needsReview(extraction: StoredReceiptExtraction, purchaseDate: Date | null): boolean {
  return extraction.confidence < REVIEW_CONFIDENCE_THRESHOLD || purchaseDate === null;
}

export async function createItemsFromDocument(
  userId: string,
  documentId: string,
): Promise<CreateItemsResult> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (!ITEM_SOURCE_KINDS.includes(document.kind)) return NO_ITEMS;

  const existingItemIds = await findItemIdsByPrimaryDocument(userId, documentId);
  if (existingItemIds.length > 0) return { itemIds: existingItemIds, createdCount: 0 };

  const extraction = readReceiptExtraction(document.extraction);
  if (!extraction) return NO_ITEMS;

  const drafts = buildItemDrafts(extraction.fields);
  if (drafts.length === 0) return NO_ITEMS;

  const { fields } = extraction;
  const purchaseDate = parseCalendarDate(fields.purchaseDate);
  const reviewNeeded = needsReview(extraction, purchaseDate);

  return withTransaction(async (tx) => {
    const itemIds: string[] = [];
    let createdCount = 0;

    for (const draft of drafts) {
      const matchedId = await findMatchingItemId(userId, fields.merchant, purchaseDate, draft, tx);
      if (matchedId) {
        itemIds.push(matchedId);
        continue;
      }

      const item = await createItem(
        {
          userId,
          name: draft.name,
          brand: draft.brand,
          model: draft.model,
          serialNumber: draft.serialNumber,
          merchant: fields.merchant,
          purchaseDate,
          priceMinor: draft.priceMinor,
          currency: readCurrency(fields.currency),
          warrantyMonths: fields.warrantyMonths,
          warrantyEndsAt: computeWarrantyEndsAt(purchaseDate, fields.warrantyMonths),
          returnWindowDays: fields.returnWindowDays,
          returnDeadline: computeReturnDeadline(purchaseDate, fields.returnWindowDays),
          fieldsConfidence: fields.fieldConfidence ?? undefined,
          needsReview: reviewNeeded,
          primaryDocumentId: documentId,
        },
        tx,
      );

      await appendEvent(
        {
          userId,
          type: EvidenceEventType.ITEM_CREATED,
          subjectType: EVIDENCE_SUBJECT.ITEM,
          subjectId: item.id,
          payload: { itemId: item.id, documentId, name: item.name },
        },
        tx,
      );

      itemIds.push(item.id);
      createdCount += 1;
    }

    if (!document.itemId) await attachDocumentToItem(userId, documentId, itemIds[0], tx);

    return { itemIds, createdCount };
  });
}

async function findMatchingItemId(
  userId: string,
  merchant: string | null,
  purchaseDate: Date | null,
  draft: ItemDraft,
  db: DbClient,
): Promise<string | null> {
  if (!merchant || !purchaseDate) return null;

  const candidates = await findMatchCandidates(
    {
      userId,
      merchant,
      purchaseDateFrom: shiftCalendarDays(purchaseDate, -MATCH_WINDOW_DAYS),
      purchaseDateTo: shiftCalendarDays(purchaseDate, MATCH_WINDOW_DAYS),
    },
    db,
  );

  return candidates.find((candidate) => isSameProduct(candidate, draft))?.id ?? null;
}

const EDITABLE_FIELDS = [
  "name",
  "brand",
  "model",
  "serialNumber",
  "merchant",
  "notes",
  "purchaseDate",
  "priceMinor",
  "currency",
  "warrantyMonths",
  "returnWindowDays",
] as const;

type EditableField = (typeof EDITABLE_FIELDS)[number];
type FieldValue = string | number | null;
type FieldChange = { from: FieldValue; to: FieldValue };
type FieldSnapshot = {
  name: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  merchant: string | null;
  notes: string | null;
  purchaseDate: string | null;
  priceMinor: number | null;
  currency: string;
  warrantyMonths: number | null;
  returnWindowDays: number | null;
};

function snapshotOf(item: NonNullable<Awaited<ReturnType<typeof findItemForUser>>>): FieldSnapshot {
  return {
    name: item.name,
    brand: item.brand,
    model: item.model,
    serialNumber: item.serialNumber,
    merchant: item.merchant,
    notes: item.notes,
    purchaseDate: toCalendarString(item.purchaseDate),
    priceMinor: item.priceMinor,
    currency: item.currency,
    warrantyMonths: item.warrantyMonths,
    returnWindowDays: item.returnWindowDays,
  };
}

function diffFields(
  before: FieldSnapshot,
  edits: Partial<FieldSnapshot>,
): Partial<Record<EditableField, FieldChange>> {
  const changes: Partial<Record<EditableField, FieldChange>> = {};

  for (const field of EDITABLE_FIELDS) {
    const next = edits[field];
    if (next === undefined || next === before[field]) continue;
    changes[field] = { from: before[field], to: next };
  }

  return changes;
}

export function updateItem(userId: string, input: UpdateItemInput) {
  const { itemId, confirmReviewed, ...edits } = input;

  return withTransaction(async (tx) => {
    const item = await findItemForUser(userId, itemId, tx);
    if (!item) throw new NotFoundError();

    const before = snapshotOf(item);
    const changes = diffFields(before, edits);
    const changedFields = Object.keys(changes);
    const clearsReviewFlag = confirmReviewed === true && item.needsReview;

    if (changedFields.length === 0 && !clearsReviewFlag) return item;

    const newValues = Object.fromEntries(
      Object.entries(changes).map(([field, change]) => [field, change.to]),
    ) as Partial<FieldSnapshot>;
    const merged = { ...before, ...newValues };

    const purchaseDate = parseCalendarDate(merged.purchaseDate);

    const updated = await updateItemFields(
      userId,
      itemId,
      {
        ...newValues,
        purchaseDate,
        warrantyEndsAt: computeWarrantyEndsAt(purchaseDate, merged.warrantyMonths),
        returnDeadline: computeReturnDeadline(purchaseDate, merged.returnWindowDays),
        ...(confirmReviewed ? { needsReview: false } : {}),
      },
      tx,
    );

    await scheduleForItem(updated, tx);
    if (confirmReviewed) await markItemDocumentsReviewed(userId, itemId, tx);

    if (changedFields.length > 0) {
      await appendEvent(
        {
          userId,
          type: EvidenceEventType.ITEM_FIELD_CHANGED,
          subjectType: EVIDENCE_SUBJECT.ITEM,
          subjectId: itemId,
          payload: { itemId, changes },
        },
        tx,
      );
    }

    return updated;
  });
}

export async function listItems(userId: string, input: ListItemsInput = {}) {
  const { status, search, expiringWithinDays, limit, cursor } = listItemsSchema.parse(input);

  const today = await getUserToday(userId);
  const rows = await listItemsForUser({
    userId,
    status,
    search,
    expiringFrom: expiringWithinDays ? today : undefined,
    expiringTo: expiringWithinDays ? shiftCalendarDays(today, expiringWithinDays) : undefined,
    limit,
    cursor,
  });

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;

  return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
}

export async function getItemWithDocuments(userId: string, itemId: string) {
  const item = await findItemWithDocuments(userId, itemId);
  if (!item) throw new NotFoundError();

  const { primaryDocument, ...rest } = item;
  const isMissingSource =
    primaryDocument && !primaryDocument.deletedAt && !item.documents.some((document) => document.id === primaryDocument.id);
  if (!primaryDocument || !isMissingSource) return rest;

  return { ...rest, documents: [primaryDocument, ...item.documents] };
}

export function archiveItem(userId: string, itemId: string) {
  return withTransaction(async (tx) => {
    const item = await findItemForUser(userId, itemId, tx);
    if (!item) throw new NotFoundError();
    if (item.status === ItemStatus.ARCHIVED) return item;

    const archived = await updateItemFields(userId, itemId, { status: ItemStatus.ARCHIVED }, tx);
    await cancelForItem(userId, itemId, tx);

    await appendEvent(
      {
        userId,
        type: EvidenceEventType.ITEM_FIELD_CHANGED,
        subjectType: EVIDENCE_SUBJECT.ITEM,
        subjectId: itemId,
        payload: { itemId, changes: { status: { from: item.status, to: ItemStatus.ARCHIVED } } },
      },
      tx,
    );

    return archived;
  });
}

export async function createManualItem(userId: string, input: CreateItemInput) {
  await enforceRateLimit(userId, "MUTATION");
  const data = createItemSchema.parse(input);
  const purchaseDate = parseCalendarDate(data.purchaseDate);

  return withTransaction(async (tx) => {
    const item = await createItem(
      {
        userId,
        name: data.name,
        brand: data.brand,
        model: data.model,
        serialNumber: data.serialNumber,
        merchant: data.merchant,
        notes: data.notes,
        purchaseDate,
        priceMinor: data.priceMinor,
        currency: data.currency,
        warrantyMonths: data.warrantyMonths,
        warrantyEndsAt: computeWarrantyEndsAt(purchaseDate, data.warrantyMonths),
        returnWindowDays: data.returnWindowDays,
        returnDeadline: computeReturnDeadline(purchaseDate, data.returnWindowDays),
      },
      tx,
    );

    await scheduleForItem(item, tx);
    await appendEvent(
      {
        userId,
        type: EvidenceEventType.ITEM_CREATED,
        subjectType: EVIDENCE_SUBJECT.ITEM,
        subjectId: item.id,
        payload: { itemId: item.id, name: item.name, manual: true },
      },
      tx,
    );

    return item;
  });
}

export async function getItemDetail(userId: string, itemId: string) {
  const item = await getItemWithDocuments(userId, itemId);
  const [reminders, claims] = await Promise.all([
    findRemindersForItem(userId, itemId),
    listClaimsForItem(userId, itemId),
  ]);

  return {
    ...item,
    reminders: reminders
      .filter((reminder) => reminder.status !== "CANCELLED")
      .sort((a, b) => a.remindAt.getTime() - b.remindAt.getTime())
      .map(({ id, type, remindAt, status }) => ({ id, type, remindAt, status })),
    claims,
  };
}
