import "server-only";

import { connection } from "next/server";
import { redirect } from "next/navigation";
import { cache } from "react";

import { SIGN_IN_PATH } from "@/lib/constants";
import { ForbiddenError, UnauthenticatedError } from "@/server/errors";
import { findAccountDeletionState } from "@/server/modules/users/users.repository";

import { auth } from "./auth";

const DELETION_PENDING_MESSAGE =
  "Your account is scheduled for deletion. Cancel the deletion in Settings to keep using ProofVault.";

const getDeletionState = cache((userId: string) => findAccountDeletionState(userId));

export const getOptionalUser = cache(async () => {
  const session = await auth();
  return session?.user ?? null;
});

export async function requireUserAllowingPendingDeletion() {
  const user = await getOptionalUser();
  if (!user) throw new UnauthenticatedError();

  const state = await getDeletionState(user.id);
  if (!state) throw new UnauthenticatedError();

  return user;
}

export async function requireUser() {
  const user = await requireUserAllowingPendingDeletion();

  const state = await getDeletionState(user.id);
  if (state?.deletedAt) throw new ForbiddenError(DELETION_PENDING_MESSAGE);

  return user;
}

export async function requireUserOrRedirect() {
  await connection();
  const user = await getOptionalUser();
  if (!user) redirect(SIGN_IN_PATH);
  return user;
}
