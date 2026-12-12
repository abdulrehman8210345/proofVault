import "server-only";

import { randomUUID } from "node:crypto";

import { ACCOUNT_DELETION_GRACE_DAYS } from "@/lib/constants";
import type { UpdateProfileInput } from "@/lib/validators/user.schema";
import { ConflictError, NotFoundError, ProviderError } from "@/server/errors";
import { inngest } from "@/server/inngest/client";
import {
  userDeletionRequested,
  userExportRequested,
} from "@/server/inngest/events";
import { createLogger } from "@/server/logger";
import { buildInboxAddress } from "@/server/modules/inbound-email/inbound-email.service";
import { rescheduleRemindersForUser } from "@/server/modules/reminders/reminders.service";
import { enforceRateLimit } from "@/server/security/rate-limit";

import {
  clearDeletionRequest,
  findInboxToken,
  findTimeZone,
  findProfile,
  markDeletionRequested,
  replaceInboxToken,
  updateProfileFields,
} from "./users.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

export type InboxAddress = { address: string | null };

export type Profile = {
  name: string | null;
  email: string;
  image: string | null;
  timezone: string;
  emailRemindersEnabled: boolean;
  inboxAddress: string | null;
  deletionScheduledFor: Date | null;
};

function graceDeadline(requestedAt: Date): Date {
  return new Date(requestedAt.getTime() + ACCOUNT_DELETION_GRACE_DAYS * DAY_MS);
}

export async function getInboxAddress(userId: string): Promise<InboxAddress> {
  const user = await findInboxToken(userId);
  if (!user) throw new NotFoundError();

  return { address: buildInboxAddress(user.inboxToken) };
}

export async function rotateInboxToken(userId: string): Promise<InboxAddress> {
  await enforceRateLimit(userId, "MUTATION");
  const user = await replaceInboxToken(userId, randomUUID());
  createLogger({ module: "users", userId }).info(
    { event: "users.inbox_token_rotated" },
    "Inbox token rotated",
  );

  return { address: buildInboxAddress(user.inboxToken) };
}

export async function getProfile(userId: string): Promise<Profile> {
  const user = await findProfile(userId);
  if (!user) throw new NotFoundError();

  return {
    name: user.name,
    email: user.email,
    image: user.image,
    timezone: user.timezone,
    emailRemindersEnabled: user.emailRemindersEnabled,
    inboxAddress: buildInboxAddress(user.inboxToken),
    deletionScheduledFor: user.deletedAt ? graceDeadline(user.deletedAt) : null,
  };
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<void> {
  await enforceRateLimit(userId, "MUTATION");

  const before = await findProfile(userId);
  if (!before) throw new NotFoundError();

  await updateProfileFields(userId, input);

  const turnedOn =
    input.emailRemindersEnabled === true && !before.emailRemindersEnabled;
  if (turnedOn) await rescheduleRemindersForUser(userId);
}

export async function adoptDeviceTimeZone(
  userId: string,
  timezone: string,
): Promise<boolean> {
  const current = await findTimeZone(userId);
  if (current !== "UTC" || timezone === "UTC") return false;

  await updateProfileFields(userId, { timezone });
  await rescheduleRemindersForUser(userId);
  return true;
}

export async function requestDataExport(
  userId: string,
): Promise<{ exportId: string }> {
  await enforceRateLimit(userId, "MUTATION");

  const exportId = randomUUID();
  try {
    await inngest.send(userExportRequested.create({ userId, exportId }));
  } catch (error) {
    createLogger({ module: "users", userId }).error(
      { err: error, event: "users.export_not_queued" },
      "Could not queue the data export",
    );
    throw new ProviderError();
  }

  return { exportId };
}

export async function requestAccountDeletion(
  userId: string,
): Promise<{ scheduledFor: Date }> {
  await enforceRateLimit(userId, "MUTATION");

  const requestedAt = new Date();
  if (!(await markDeletionRequested(userId, requestedAt))) {
    throw new ConflictError("Account deletion is already scheduled.");
  }

  try {
    await inngest.send(
      userDeletionRequested.create({
        userId,
        requestedAt: requestedAt.toISOString(),
      }),
    );
  } catch (error) {
    await clearDeletionRequest(userId, new Date(0));
    createLogger({ module: "users", userId }).error(
      { err: error, event: "users.deletion_not_queued" },
      "Could not queue account deletion",
    );
    throw new ProviderError();
  }

  return { scheduledFor: graceDeadline(requestedAt) };
}

export async function cancelAccountDeletion(userId: string): Promise<void> {
  const stillInGrace = new Date(
    Date.now() - ACCOUNT_DELETION_GRACE_DAYS * DAY_MS,
  );
  if (!(await clearDeletionRequest(userId, stillInGrace))) {
    throw new ConflictError("There is no account deletion to cancel.");
  }

  const profile = await findProfile(userId);
  if (profile?.emailRemindersEnabled) await rescheduleRemindersForUser(userId);
}
