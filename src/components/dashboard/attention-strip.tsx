import { BellRing, FileWarning, MessageCircleQuestion } from "lucide-react";
import Link from "next/link";

import type { DashboardData } from "@/server/modules/dashboard/dashboard.service";
import { pluralize } from "@/lib/format";

type AttentionStripProps = { attention: DashboardData["attention"] };

export function AttentionStrip({ attention }: AttentionStripProps) {
  const entries = [
    {
      count: attention.claimsWaitingOnYou,
      icon: MessageCircleQuestion,
      text: `${pluralize(attention.claimsWaitingOnYou, "claim")} waiting on you`,
      href: "/claims",
    },
    {
      count: attention.documentsToReview,
      icon: FileWarning,
      text: `${pluralize(attention.documentsToReview, "document")} to review`,
      href: "/documents",
    },
    {
      count: attention.documentsFailed,
      icon: FileWarning,
      text: `${pluralize(attention.documentsFailed, "document")} could not be read`,
      href: "/documents",
    },
  ].filter((entry) => entry.count > 0);

  if (entries.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Needs your attention"
      className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-lime-ink/20 bg-lime/25 px-4 py-3"
    >
      <p className="flex items-center gap-2 font-mono text-[11px] tracking-widest text-teal uppercase">
        <BellRing className="size-4" aria-hidden />
        Needs your attention
      </p>
      <ul className="flex flex-wrap gap-2">
        {entries.map(({ icon: Icon, text, href }) => (
          <li key={text}>
            <Link
              href={href}
              className="inline-flex items-center gap-2 rounded-full border border-teal/15 bg-card px-3 py-1.5 text-sm font-medium shadow-sm transition-colors hover:border-teal/40"
            >
              <Icon className="size-4 text-lime-ink" aria-hidden />
              {text}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
