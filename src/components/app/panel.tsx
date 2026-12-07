import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-2xl border border-teal/15 bg-card shadow-soft", className)}>{children}</section>;
}

type PanelHeaderProps = {
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
};

export function PanelHeader({ title, description, href, linkLabel = "View all" }: PanelHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
      <div className="space-y-0.5">
        <h2 className="text-lg font-medium">{title}</h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {href ? (
        <Link
          href={href}
          className="shrink-0 rounded-md px-2 py-1 font-mono text-xs tracking-wide text-teal/70 uppercase transition-colors hover:bg-lime/60 hover:text-teal"
        >
          {linkLabel} ▸
        </Link>
      ) : null}
    </div>
  );
}

type PanelEmptyProps = { icon: LucideIcon; title: string; text: string; action?: ReactNode };

export function PanelEmpty({ icon: Icon, title, text, action }: PanelEmptyProps) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-xl bg-teal/10 text-teal">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="font-medium">{title}</p>
      <p className="max-w-xs text-sm text-muted-foreground">{text}</p>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

export function PanelList({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-teal/10 border-t border-teal/10">{children}</ul>;
}
