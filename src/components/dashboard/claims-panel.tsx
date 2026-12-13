import { Scale } from "lucide-react";
import Link from "next/link";

import { Panel, PanelEmpty, PanelHeader, PanelList } from "@/components/app/panel";
import { ClaimStatusBadge } from "@/components/shared/status-badge";
import { formatTimestampDate } from "@/lib/format";
import { CLAIM_TYPE_LABELS } from "@/lib/labels";
import type { DashboardData } from "@/server/modules/dashboard/dashboard.service";

export function ClaimsPanel({ claims, timeZone }: { claims: DashboardData["openClaims"]; timeZone: string }) {
  return (
    <Panel>
      <PanelHeader title="Open claims" href="/claims" />
      {claims.length === 0 ? (
        <PanelEmpty
          icon={Scale}
          title="No open claims"
          text="Start a claim from an item when something goes wrong. You approve every letter."
        />
      ) : (
        <PanelList>
          {claims.map((claim) => (
            <li key={claim.id}>
              <Link
                href={`/claims/${claim.id}`}
                className="block space-y-1.5 px-5 py-3.5 transition-colors hover:bg-lime/20"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="truncate font-medium">{claim.item?.name ?? claim.case?.title ?? "Claim"}</span>
                  <ClaimStatusBadge status={claim.status} />
                </span>
                <span className="block text-sm text-muted-foreground">
                  {CLAIM_TYPE_LABELS[claim.type]} · updated {formatTimestampDate(claim.updatedAt, timeZone)}
                </span>
              </Link>
            </li>
          ))}
        </PanelList>
      )}
    </Panel>
  );
}
