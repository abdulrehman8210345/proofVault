import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type CtaProps = { href: string; children: ReactNode; className?: string };

export function PrimaryCta({ href, children, className }: CtaProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex h-12 items-center gap-2.5 rounded-full bg-lime px-6 text-base font-medium text-teal shadow-glow ring-1 ring-lime-ink/10 transition duration-200 hover:-translate-y-0.5 hover:bg-lime/90 focus-visible:ring-3 focus-visible:ring-teal/40 focus-visible:outline-none",
        className,
      )}
    >
      {children}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

export function SecondaryCta({ href, children, className }: CtaProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-12 items-center gap-2 rounded-full border border-teal/20 bg-card px-5 font-mono text-sm tracking-wide text-teal uppercase shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-teal/40 focus-visible:ring-3 focus-visible:ring-teal/40 focus-visible:outline-none",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function TextCta({ href, children, className }: CtaProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md bg-lime px-2 py-1 font-mono text-sm tracking-wide text-teal uppercase transition hover:bg-lime/70",
        className,
      )}
    >
      {children}
      <span aria-hidden>▸</span>
    </Link>
  );
}
