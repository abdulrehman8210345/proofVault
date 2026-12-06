import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { DocumentKind, DocumentStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export function findCaseForUser(userId: string, caseId: string, db: DbClient = prisma) {
  return db.case.findFirst({ where: { id: caseId, userId } });
}

export function countCasesForUser(userId: string, db: DbClient = prisma) {
  return db.case.count({ where: { userId } });
}

export function createCase(data: Prisma.CaseUncheckedCreateInput, db: DbClient = prisma) {
  return db.case.create({ data });
}

export function updateCaseFields(
  userId: string,
  caseId: string,
  data: Prisma.CaseUncheckedUpdateInput,
  db: DbClient = prisma,
) {
  return db.case.update({ where: { id: caseId, userId }, data });
}

export function listCasesForUser(userId: string, db: DbClient = prisma) {
  return db.case.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
}

export function listRooms(caseId: string, db: DbClient = prisma) {
  return db.room.findMany({ where: { caseId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
}

export function createRoom(data: Prisma.RoomUncheckedCreateInput, db: DbClient = prisma) {
  return db.room.create({ data });
}

export function findRoomForUser(userId: string, roomId: string, db: DbClient = prisma) {
  return db.room.findFirst({ where: { id: roomId, case: { userId } } });
}

export function countComparisonsForRoom(roomId: string, db: DbClient = prisma) {
  return db.photoComparison.count({ where: { roomId } });
}

export async function deleteRoomRow(roomId: string, db: DbClient = prisma): Promise<void> {
  await db.room.delete({ where: { id: roomId } });
}

export async function detachPhotosFromRoom(roomId: string, db: DbClient = prisma): Promise<void> {
  await db.document.updateMany({ where: { roomId }, data: { roomId: null, movePhase: null } });
}

export async function countPhotosByRoomAndPhase(caseId: string, db: DbClient = prisma) {
  const groups = await db.document.groupBy({
    by: ["roomId", "movePhase"],
    where: {
      caseId,
      kind: DocumentKind.PHOTO,
      status: DocumentStatus.READY,
      deletedAt: null,
    },
    _count: { _all: true },
  });

  return groups.map((group) => ({
    roomId: group.roomId,
    movePhase: group.movePhase,
    count: group._count._all,
  }));
}

export function listCasePhotos(userId: string, caseId: string, db: DbClient = prisma) {
  return db.document.findMany({
    where: { userId, caseId, kind: DocumentKind.PHOTO, deletedAt: null },
    orderBy: [{ capturedAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    select: {
      id: true,
      originalFilename: true,
      status: true,
      roomId: true,
      movePhase: true,
      capturedAt: true,
      thumbnailKey: true,
      createdAt: true,
    },
  });
}
