import "server-only";

import { DocumentKind, MovePhase } from "@/generated/prisma/enums";
import { MAX_ROOMS_PER_CASE } from "@/lib/constants";
import { parseCalendarDate } from "@/lib/deadlines";
import type {
  AddRoomInput,
  AssignPhotoInput,
  CreateCaseInput,
  UpdateCaseInput,
} from "@/lib/validators/case.schema";
import { updateChunkLinks } from "@/server/db/sql/update-chunk-links";
import { withTransaction } from "@/server/db/transaction";
import { ConflictError, NotFoundError, QuotaError, ValidationError } from "@/server/errors";
import { getCaseLimit } from "@/server/modules/billing/billing.entitlements";
import { lockUserCredits } from "@/server/modules/billing/billing.repository";
import {
  assignDocumentToRoom,
  findDocumentForUser,
} from "@/server/modules/documents/documents.repository";

import {
  countCasesForUser,
  countComparisonsForRoom,
  countPhotosByRoomAndPhase,
  createCase as insertCase,
  createRoom,
  deleteRoomRow,
  detachPhotosFromRoom,
  findCaseForUser,
  findRoomForUser,
  listCasePhotos,
  listCasesForUser,
  listRooms,
  updateCaseFields,
} from "./cases.repository";
import { countConfirmedFindings, countPendingFindings } from "./comparisons.repository";

export type RoomReadiness = {
  roomId: string;
  name: string;
  moveInPhotos: number;
  moveOutPhotos: number;
  isReady: boolean;
};

export type CaseOverview = {
  case: NonNullable<Awaited<ReturnType<typeof findCaseForUser>>>;
  rooms: RoomReadiness[];
  unassignedPhotos: number;
  readiness: { isReady: boolean; missing: string[] };
  dispute: { pendingFindings: number; confirmedFindings: number; canStartLetter: boolean };
};

function toDateOrNull(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  return value === null ? null : parseCalendarDate(value);
}

export async function createCase(userId: string, input: CreateCaseInput) {
  return withTransaction(async (tx) => {
    await lockUserCredits(tx, userId);

    const [used, limit] = await Promise.all([countCasesForUser(userId, tx), getCaseLimit(userId, tx)]);
    if (used >= limit) {
      throw new QuotaError("You have used your free case. Buy a Dispute Pack to add another.");
    }

    return insertCase(
      {
        userId,
        type: input.type,
        title: input.title,
        counterpartyName: input.counterpartyName,
        counterpartyEmail: input.counterpartyEmail,
        propertyAddress: input.propertyAddress,
        leaseStart: toDateOrNull(input.leaseStart),
        leaseEnd: toDateOrNull(input.leaseEnd),
        depositAmountMinor: input.depositAmountMinor,
        currency: input.currency,
        notes: input.notes,
      },
      tx,
    );
  });
}

export async function updateCase(userId: string, { caseId, ...fields }: UpdateCaseInput) {
  const existing = await findCaseForUser(userId, caseId);
  if (!existing) throw new NotFoundError();

  const leaseStart = toDateOrNull(fields.leaseStart);
  const leaseEnd = toDateOrNull(fields.leaseEnd);
  const finalStart = leaseStart === undefined ? existing.leaseStart : leaseStart;
  const finalEnd = leaseEnd === undefined ? existing.leaseEnd : leaseEnd;
  if (finalStart && finalEnd && finalEnd < finalStart) {
    throw new ValidationError("The lease cannot end before it starts.");
  }

  return updateCaseFields(userId, caseId, {
    title: fields.title,
    counterpartyName: fields.counterpartyName,
    counterpartyEmail: fields.counterpartyEmail,
    propertyAddress: fields.propertyAddress,
    leaseStart,
    leaseEnd,
    depositAmountMinor: fields.depositAmountMinor,
    currency: fields.currency,
    notes: fields.notes,
  });
}

export function listCases(userId: string) {
  return listCasesForUser(userId);
}

export async function addRoom(userId: string, { caseId, name }: AddRoomInput) {
  if (!(await findCaseForUser(userId, caseId))) throw new NotFoundError();

  const rooms = await listRooms(caseId);
  if (rooms.length >= MAX_ROOMS_PER_CASE) {
    throw new ConflictError(`A case can have at most ${MAX_ROOMS_PER_CASE} rooms.`);
  }
  if (rooms.some((room) => room.name.toLowerCase() === name.toLowerCase())) {
    throw new ConflictError("This case already has a room with that name.");
  }

  const nextSortOrder = rooms.reduce((highest, room) => Math.max(highest, room.sortOrder), -1) + 1;
  return createRoom({ caseId, name, sortOrder: nextSortOrder });
}

export async function deleteRoom(userId: string, roomId: string): Promise<void> {
  const room = await findRoomForUser(userId, roomId);
  if (!room) throw new NotFoundError();

  if ((await countComparisonsForRoom(roomId)) > 0) {
    throw new ConflictError("This room already has a photo comparison, so it can't be deleted.");
  }

  await withTransaction(async (tx) => {
    await detachPhotosFromRoom(roomId, tx);
    await deleteRoomRow(roomId, tx);
  });
}

export async function assignPhoto(
  userId: string,
  { documentId, roomId, phase }: AssignPhotoInput,
): Promise<void> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();
  if (document.kind !== DocumentKind.PHOTO) {
    throw new ValidationError("Only room photos can be assigned to a room.");
  }

  const room = await findRoomForUser(userId, roomId);
  if (!room) throw new NotFoundError();

  await withTransaction(async (tx) => {
    await assignDocumentToRoom(
      userId,
      documentId,
      { caseId: room.caseId, roomId, movePhase: phase },
      tx,
    );
    await updateChunkLinks({
      userId,
      documentId,
      itemId: document.itemId,
      caseId: room.caseId,
      kind: document.kind,
      db: tx,
    });
  });
}

export async function getCaseOverview(userId: string, caseId: string): Promise<CaseOverview> {
  const rentalCase = await findCaseForUser(userId, caseId);
  if (!rentalCase) throw new NotFoundError();

  const [rooms, counts, pendingFindings, confirmedFindings] = await Promise.all([
    listRooms(caseId),
    countPhotosByRoomAndPhase(caseId),
    countPendingFindings(caseId),
    countConfirmedFindings(caseId),
  ]);

  const countFor = (roomId: string, phase: MovePhase) =>
    counts.find((entry) => entry.roomId === roomId && entry.movePhase === phase)?.count ?? 0;

  const roomReadiness: RoomReadiness[] = rooms.map((room) => {
    const moveInPhotos = countFor(room.id, MovePhase.MOVE_IN);
    const moveOutPhotos = countFor(room.id, MovePhase.MOVE_OUT);
    return {
      roomId: room.id,
      name: room.name,
      moveInPhotos,
      moveOutPhotos,
      isReady: moveInPhotos > 0 && moveOutPhotos > 0,
    };
  });

  const missing = roomReadiness.flatMap((room) => [
    ...(room.moveInPhotos === 0 ? [`${room.name}: add a move-in photo`] : []),
    ...(room.moveOutPhotos === 0 ? [`${room.name}: add a move-out photo`] : []),
  ]);
  if (rooms.length === 0) missing.push("Add at least one room");

  const unassignedPhotos = counts
    .filter((entry) => entry.roomId === null)
    .reduce((total, entry) => total + entry.count, 0);

  return {
    case: rentalCase,
    rooms: roomReadiness,
    unassignedPhotos,
    readiness: { isReady: missing.length === 0, missing },
    dispute: { pendingFindings, confirmedFindings, canStartLetter: pendingFindings === 0 },
  };
}

export async function listPhotos(userId: string, caseId: string) {
  if (!(await findCaseForUser(userId, caseId))) throw new NotFoundError();
  return listCasePhotos(userId, caseId);
}
