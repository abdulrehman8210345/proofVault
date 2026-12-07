import Link from "next/link";

import { Panel, PanelHeader } from "@/components/app/panel";
import { UsageMeter } from "@/components/app/usage-meter";
import type { Entitlements } from "@/server/modules/billing/billing.entitlements";

export function UsagePanel({ entitlements }: { entitlements: Entitlements }) {
  const isFree = entitlements.plan === "FREE";
  const lettersLeft =
    Math.max(entitlements.claimDrafts.freeLimit - entitlements.claimDrafts.freeUsed, 0) + entitlements.claimDrafts.credits;

  return (
    <Panel>
      <PanelHeader title="Plan and usage" href="/billing" linkLabel="Billing" />
      <div className="space-y-5 px-5 pb-5">
        <p className="flex items-center gap-2">
          <span className="rounded-full bg-lime px-2.5 py-1 font-mono text-[11px] tracking-widest text-teal uppercase">
            {isFree ? "Free plan" : "Dispute Pack"}
          </span>
          <span className="text-sm text-muted-foreground">
            {lettersLeft} claim {lettersLeft === 1 ? "letter" : "letters"} left
          </span>
        </p>

        <div className="space-y-4">
          <UsageMeter label="Documents" used={entitlements.documents.used} limit={entitlements.documents.limit} />
          <UsageMeter
            label="Ask questions today"
            used={entitlements.aiQuestions.usedToday}
            limit={entitlements.aiQuestions.limit}
          />
          <UsageMeter label="Rental cases" used={entitlements.cases.used} limit={entitlements.cases.limit} />
        </div>

        {isFree ? (
          <Link
            href="/billing"
            className="flex items-center justify-between gap-3 rounded-xl border border-teal/15 bg-background px-4 py-3 text-sm font-medium transition-colors hover:border-teal/40"
          >
            <span className="min-w-0">Need more room for a claim?</span>
            <span className="shrink-0 font-mono text-xs tracking-wide whitespace-nowrap text-teal uppercase">The pack ▸</span>
          </Link>
        ) : null}
      </div>
    </Panel>
  );
}
