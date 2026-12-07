import Link from "next/link";

import { requireUserOrRedirect } from "@/server/auth/session";
import { getCachedEntitlements } from "@/server/modules/dashboard/dashboard.service";

export async function SidebarUsage() {
  const user = await requireUserOrRedirect();
  const { plan, documents } = await getCachedEntitlements(user.id);
  const ratio = documents.limit > 0 ? Math.min(documents.used / documents.limit, 1) : 0;

  return (
    <Link
      href="/billing"
      className="space-y-2.5 rounded-xl border border-sidebar-border bg-sidebar-accent/50 p-3 transition-colors hover:bg-sidebar-accent group-data-[collapsible=icon]:hidden"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] tracking-widest text-sidebar-primary uppercase">
          {plan === "FREE" ? "Free plan" : "Dispute Pack"}
        </span>
        <span className="font-mono text-[11px] text-sidebar-foreground/60 tabular-nums">
          {documents.used}/{documents.limit}
        </span>
      </span>
      <span className="block h-1.5 overflow-hidden rounded-full bg-sidebar-foreground/15">
        <span className="block h-full rounded-full bg-sidebar-primary" style={{ width: `${ratio * 100}%` }} />
      </span>
      <span className="block text-xs text-sidebar-foreground/60">
        {plan === "FREE" ? "Documents used · view the Dispute Pack" : "Documents used"}
      </span>
    </Link>
  );
}
