import "server-only";

import { DocumentKind } from "@/generated/prisma/enums";
import { updateChunkLinks } from "@/server/db/sql/update-chunk-links";
import { withTransaction } from "@/server/db/transaction";
import { findActiveItemsForUser } from "@/server/modules/items/items.repository";

import {
  findDocumentForUser,
  updateDocumentLinks,
} from "./documents.repository";

const LINKABLE_KINDS: DocumentKind[] = [
  DocumentKind.WARRANTY_CARD,
  DocumentKind.MANUAL,
];
const MIN_MODEL_CORE_LENGTH = 3;

type CandidateItem = {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
};

function squash(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function words(value: string): string {
  return ` ${value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
}

function modelCore(model: string): string {
  return model
    .split(/[-\s]/)[0]
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function itemMentionedIn(text: string, item: CandidateItem): boolean {
  const squashed = squash(text);
  const spaced = words(text);

  if (item.serialNumber && squashed.includes(squash(item.serialNumber)))
    return true;
  if (spaced.includes(words(item.name))) return true;

  const core = item.model ? modelCore(item.model) : "";
  return Boolean(
    item.brand &&
    core.length >= MIN_MODEL_CORE_LENGTH &&
    spaced.includes(words(item.brand)) &&
    squashed.includes(core),
  );
}

export function pickMatchingItemId(
  text: string,
  items: CandidateItem[],
): string | null {
  const matches = items.filter((item) => itemMentionedIn(text, item));
  if (matches.length === 0) return null;

  const identities = new Set(
    matches.map((item) => squash(item.serialNumber ?? item.name)),
  );
  return identities.size === 1 ? matches[0].id : null;
}

export async function autoLinkDocumentToItem(
  userId: string,
  documentId: string,
): Promise<void> {
  const document = await findDocumentForUser(userId, documentId);
  if (
    !document ||
    document.itemId ||
    document.caseId ||
    !document.extractedText
  )
    return;
  if (!LINKABLE_KINDS.includes(document.kind)) return;

  const itemId = pickMatchingItemId(
    document.extractedText,
    await findActiveItemsForUser(userId),
  );
  if (!itemId) return;

  await withTransaction(async (tx) => {
    await updateDocumentLinks(
      userId,
      document.id,
      {
        kind: document.kind,
        itemId,
        caseId: null,
        roomId: document.roomId,
        movePhase: document.movePhase,
      },
      tx,
    );
    await updateChunkLinks({
      userId,
      documentId: document.id,
      itemId,
      caseId: null,
      kind: document.kind,
      db: tx,
    });
  });
}
