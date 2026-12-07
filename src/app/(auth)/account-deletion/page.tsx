import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountDeletionPending } from "@/components/layout/account-deletion-pending";
import { Logo } from "@/components/marketing/logo";
import { Button } from "@/components/ui/button";
import { ACCOUNT_DELETION_GRACE_DAYS, DEFAULT_SIGNED_IN_PATH } from "@/lib/constants";
import { signOutAction } from "@/server/auth/auth.actions";
import { requireUserOrRedirect } from "@/server/auth/session";
import { findAccountDeletionState } from "@/server/modules/users/users.repository";

export const metadata: Metadata = {
  title: "Account deletion",
};

const DAY_MS = 24 * 60 * 60 * 1000;

async function AccountDeletionContent() {
  const user = await requireUserOrRedirect();
  const state = await findAccountDeletionState(user.id);

  if (!state) redirect("/api/session/expired");
  if (!state.deletedAt) redirect(DEFAULT_SIGNED_IN_PATH);

  const scheduledFor = new Date(state.deletedAt.getTime() + ACCOUNT_DELETION_GRACE_DAYS * DAY_MS);

  return (
    <AccountDeletionPending
      scheduledFor={scheduledFor.toISOString()}
      signOut={
        <form action={signOutAction}>
          <Button type="submit" variant="outline" className="h-11 w-full rounded-full px-6 sm:w-auto">
            Sign out
          </Button>
        </form>
      }
    />
  );
}

export default function AccountDeletionPage() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(52rem_30rem_at_6%_-10%,rgba(198,244,50,0.3),transparent_62%),radial-gradient(46rem_28rem_at_100%_20%,rgba(216,234,238,0.95),transparent_65%)]"
      />
      <header className="relative mx-auto flex h-20 w-full max-w-[1180px] items-center px-6">
        <Logo />
      </header>
      <div className="relative flex flex-1 items-start justify-center px-4 pt-6 pb-20">
        <Suspense fallback={null}>
          <AccountDeletionContent />
        </Suspense>
      </div>
    </main>
  );
}
