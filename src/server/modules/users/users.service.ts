import "server-only";

import { randomUUID } from "node:crypto";

import { NotFoundError } from "@/server/errors";
import { createLogger } from "@/server/logger";
import { buildInboxAddress } from "@/server/modules/inbound-email/inbound-email.service";

import { findInboxToken, replaceInboxToken } from "./users.repository";

export type InboxAddress = { address: string | null };

export async function getInboxAddress(userId: string): Promise<InboxAddress> {
  const user = await findInboxToken(userId);
  if (!user) throw new NotFoundError();

  return { address: buildInboxAddress(user.inboxToken) };
}

export async function rotateInboxToken(userId: string): Promise<InboxAddress> {
  const user = await replaceInboxToken(userId, randomUUID());
  createLogger({ module: "users", userId }).info({ event: "users.inbox_token_rotated" }, "Inbox token rotated");

  return { address: buildInboxAddress(user.inboxToken) };
}
