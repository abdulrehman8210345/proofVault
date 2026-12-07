import { Panel } from "@/components/app/panel";
import { formatDate } from "@/lib/format";

import type { ClaimDetail } from "./claim-types";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}

function describeDeadline(deadline: { endsOn: string | null; status: string; daysRemaining: number | null }): string {
  if (deadline.status === "UNKNOWN" || !deadline.endsOn) return "Unknown";
  const date = formatDate(deadline.endsOn);
  if (deadline.status === "EXPIRED") return `Ended ${date}`;
  return `Open until ${date} (${deadline.daysRemaining} ${deadline.daysRemaining === 1 ? "day" : "days"} left)`;
}

export function ClaimFacts({ claim }: { claim: ClaimDetail }) {
  const { facts, reasons, missingInformation } = claim.details;
  const rows: Array<[string, string]> = [];

  if (facts?.item) {
    rows.push(["Purchased", facts.item.purchaseDate ? formatDate(facts.item.purchaseDate) : "Unknown"]);
    rows.push(["Warranty", describeDeadline(facts.item.warranty)]);
    rows.push(["Return window", describeDeadline(facts.item.returnWindow)]);
  }
  if (facts?.lease) {
    rows.push(["Lease ended", facts.lease.leaseEnd ? formatDate(facts.lease.leaseEnd) : "Unknown"]);
    if (facts.lease.depositAmountMinor !== null) {
      rows.push(["Deposit", `${(facts.lease.depositAmountMinor / 100).toFixed(2)} ${facts.lease.currency}`]);
    }
  }

  if (rows.length === 0 && reasons.length === 0 && missingInformation.length === 0) return null;

  return (
    <Panel className="space-y-4 p-5 sm:p-6">
      <h2 className="font-heading text-lg font-semibold">What we checked</h2>
      {rows.length > 0 ? (
        <dl className="divide-y divide-teal/10">
          {rows.map(([label, value]) => (
            <Row key={label} label={label} value={value} />
          ))}
        </dl>
      ) : null}
      {reasons.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Why</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {reasons.map((reason) => (
              <li key={reason}>{reason.replace(/\s*\[S\d+\]/g, "")}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {missingInformation.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Still needed</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            {missingInformation.map((missing) => (
              <li key={missing}>{missing}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </Panel>
  );
}
