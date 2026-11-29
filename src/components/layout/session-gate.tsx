import type { ReactNode } from "react";

import { requireUserOrRedirect } from "@/server/auth/session";

export async function SessionGate({ children }: { children: ReactNode }) {
  await requireUserOrRedirect();
  return <>{children}</>;
}
