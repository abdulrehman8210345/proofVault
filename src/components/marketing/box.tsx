import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type BoxProps = {
  tab?: string;
  className?: string;
  tone?: "light" | "dark";
  children: ReactNode;
};

export function Box({ tab, className, tone = "light", children }: BoxProps) {
  const dark = tone === "dark";

  return (
    <div className={cn("relative", tab && "mt-9")}>
      {tab ? (
        <span
          className={cn(
            "absolute -top-[31px] left-0 rounded-t-lg border border-b-0 px-3.5 py-1.5 font-mono text-xs tracking-widest uppercase",
            dark ? "border-ivory/20 bg-teal text-ivory/80" : "border-teal/15 bg-card text-teal/70",
          )}
        >
          {tab}
        </span>
      ) : null}
      <div
        className={cn(
          "overflow-hidden border",
          tab ? "rounded-2xl rounded-tl-md" : "rounded-2xl",
          dark ? "border-ivory/20" : "border-teal/15 bg-card/80 shadow-soft",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function MonoLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-mono text-xs tracking-widest text-teal/65 uppercase", className)}>{children}</p>;
}

export const DOT_GRID =
  "bg-[radial-gradient(circle,rgba(11,79,92,0.13)_1px,transparent_1px)] [background-size:16px_16px]";

export type Tint = "lime" | "sky" | "sand" | "mint" | "blush";

const TINTS: Record<Tint, string> = {
  lime: "bg-gradient-to-br from-lime/45 via-lime/15 to-sky/40",
  sky: "bg-gradient-to-br from-sky via-sky/60 to-mint/60",
  sand: "bg-gradient-to-br from-sand via-sand/60 to-blush/60",
  mint: "bg-gradient-to-br from-mint via-mint/60 to-lime/25",
  blush: "bg-gradient-to-br from-blush via-blush/60 to-sand/60",
};

type WindowFrameProps = { title: string; tint?: Tint; children: ReactNode; className?: string };

export function WindowFrame({ title, tint = "lime", children, className }: WindowFrameProps) {
  return (
    <div className={cn("h-full p-3 sm:p-5", TINTS[tint], className)}>
      <div className="overflow-hidden rounded-xl border border-teal/15 bg-background shadow-lift">
        <div className="flex items-center gap-3 border-b border-teal/10 bg-card px-3.5 py-2.5">
          <span aria-hidden className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-teal/15" />
            <span className="size-2.5 rounded-full bg-teal/15" />
            <span className="size-2.5 rounded-full bg-teal/15" />
          </span>
          <span className="mx-auto font-mono text-[10px] tracking-widest text-teal/55 uppercase">{title}</span>
          <span aria-hidden className="w-10" />
        </div>
        {children}
      </div>
    </div>
  );
}
