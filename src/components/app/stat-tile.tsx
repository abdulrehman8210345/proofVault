import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type StatTileProps = {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  href: string;
  highlight?: boolean;
};

export function StatTile({ label, value, hint, icon: Icon, href, highlight = false }: StatTileProps) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-teal/15 bg-card p-4 shadow-soft sm:p-5 transition-colors hover:border-teal/35 focus-visible:ring-3 focus-visible:ring-teal/30 focus-visible:outline-none"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[11px] tracking-widest text-teal/65 uppercase">{label}</p>
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-lg transition-colors",
            highlight ? "bg-lime text-teal" : "bg-teal/10 text-teal group-hover:bg-lime/70",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-3xl leading-none font-medium tracking-[-0.04em] tabular-nums sm:text-4xl">{value}</p>
      <p className="mt-2 text-xs text-muted-foreground sm:text-sm">{hint}</p>
    </Link>
  );
}
