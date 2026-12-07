import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { requireUserOrRedirect } from "@/server/auth/session";
import { findAccountDeletionState } from "@/server/modules/users/users.repository";

const SESSION_EXPIRED_PATH = "/api/session/expired";
const ACCOUNT_DELETION_PATH = "/account-deletion";

export async function SessionGate({ children }: { children: ReactNode }) {
  const user = await requireUserOrRedirect();
  const state = await findAccountDeletionState(user.id);

  if (!state) redirect(SESSION_EXPIRED_PATH);
  if (state.deletedAt) redirect(ACCOUNT_DELETION_PATH);

  return <>{children}</>;
}
