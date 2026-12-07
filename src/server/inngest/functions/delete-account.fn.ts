import "server-only";

import { ACCOUNT_DELETION_GRACE_DAYS } from "@/lib/constants";
import {
  deleteClaimGraphState,
  deleteUserFiles,
  deleteUserRows,
  readDeletionSnapshot,
} from "@/server/modules/users/users.deletion";
import { sendAccountDeletedEmail } from "@/server/modules/users/users.notifications";

import { inngest } from "../client";
import { userDeletionRequested } from "../events";

const DAY_MS = 24 * 60 * 60 * 1000;

export const deleteAccount = inngest.createFunction(
  {
    id: "delete-account",
    triggers: [userDeletionRequested],
    concurrency: { limit: 1, key: "event.data.userId" },
    retries: 3,
  },
  async ({ event, step }) => {
    const { userId, requestedAt } = event.data;

    await step.sleepUntil(
      "grace-period",
      new Date(new Date(requestedAt).getTime() + ACCOUNT_DELETION_GRACE_DAYS * DAY_MS),
    );

    const owner = await step.run("confirm-still-requested", async () => {
      const snapshot = await readDeletionSnapshot(userId);
      const stillRequested = snapshot?.deletedAt.toISOString() === requestedAt;
      return stillRequested && snapshot ? { email: snapshot.email, name: snapshot.name } : null;
    });
    if (!owner) return { userId, deleted: false };

    await step.run("delete-files", () => deleteUserFiles(userId));
    await step.run("delete-claim-state", () => deleteClaimGraphState(userId));
    await step.run("delete-rows", () => deleteUserRows(userId));
    await step.run("send-confirmation", () => sendAccountDeletedEmail(owner.email, owner.name));

    return { userId, deleted: true };
  },
);
