import { CalendarCheck, RotateCcw, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { Panel, PanelEmpty, PanelHeader, PanelList } from "@/components/app/panel";
import { DeadlineChip } from "@/components/shared/deadline-chip";
import { formatDate } from "@/lib/format";
import type { DashboardDeadline } from "@/server/modules/dashboard/dashboard.service";

export function DeadlinesPanel({ deadlines }: { deadlines: DashboardDeadline[] }) {
  return (
    <Panel>
      <PanelHeader
        title="Upcoming deadlines"
        description="Warranty and return dates in the next 90 days."
        href="/vault"
        linkLabel="Vault"
      />
      {deadlines.length === 0 ? (
        <PanelEmpty
          icon={CalendarCheck}
          title="Nothing expiring soon"
          text="When a warranty or return window is about to close, it will show up here."
        />
      ) : (
        <PanelList>
          {deadlines.map((deadline) => {
            const Icon = deadline.kind === "warranty" ? ShieldCheck : RotateCcw;

            return (
              <li key={deadline.key}>
                <Link
                  href={`/vault/${deadline.itemId}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-lime/20"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-teal/10 text-teal">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{deadline.itemName}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {deadline.merchant ? `${deadline.merchant} · ` : ""}
                      {deadline.kind === "warranty" ? "Warranty ends" : "Return window closes"}{" "}
                      {formatDate(deadline.date)}
                    </span>
                  </span>
                  <DeadlineChip date={deadline.date} noun={deadline.kind === "warranty" ? "Warranty" : "Return window"} />
                </Link>
              </li>
            );
          })}
        </PanelList>
      )}
    </Panel>
  );
}
