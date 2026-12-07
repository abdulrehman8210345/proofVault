import { TriangleAlert } from "lucide-react";
import Link from "next/link";

import { DeadlineChip } from "@/components/shared/deadline-chip";
import { ItemStatusBadge, StatusBadge } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/format";
import { formatMinorUnits } from "@/lib/money";

import type { ItemRow } from "./item-types";

export function ItemRowCard({ item }: { item: ItemRow }) {
  const subtitle = [item.brand, item.model].filter(Boolean).join(" ");
  const facts = [
    item.merchant,
    item.purchaseDate ? `Bought ${formatDate(item.purchaseDate)}` : null,
    item.priceMinor === null ? null : formatMinorUnits(item.priceMinor, item.currency),
  ].filter(Boolean);
  const active = item.status === "ACTIVE";

  return (
    <li className="relative flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-lime/15 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <Link
          href={`/vault/${item.id}`}
          className="block truncate font-medium after:absolute after:inset-0 hover:text-teal focus-visible:outline-none"
        >
          {item.name}
        </Link>
        {subtitle ? <p className="truncate text-sm text-muted-foreground">{subtitle}</p> : null}
        <p className="truncate text-xs text-muted-foreground">{facts.join(" · ") || "No purchase details yet"}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {item.needsReview ? (
          <StatusBadge label="Check details" tone="warning" icon={TriangleAlert} />
        ) : null}
        {active ? (
          <>
            <DeadlineChip date={item.warrantyEndsAt} noun="Warranty" labelled />
            <DeadlineChip date={item.returnDeadline} noun="Return window" labelled hideWhenEnded />
          </>
        ) : (
          <ItemStatusBadge status={item.status} />
        )}
      </div>
    </li>
  );
}
