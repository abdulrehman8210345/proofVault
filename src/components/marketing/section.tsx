import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { MonoLabel } from "./box";
import { Marker, Reveal } from "./motion/reveal";

type Tone = "light" | "card" | "mint" | "sand" | "dark";

type SectionProps = {
  id?: string;
  tone?: Tone;
  eyebrow?: string;
  title?: ReactNode;
  description?: string;
  align?: "left" | "center";
  className?: string;
  children?: ReactNode;
};

const TONE_CLASSES: Record<Tone, string> = {
  light: "bg-background text-foreground",
  card: "bg-card text-foreground",
  mint: "bg-gradient-to-b from-background via-mint/70 to-background text-foreground",
  sand: "bg-gradient-to-b from-background via-sand/55 to-background text-foreground",
  dark: "bg-teal text-ivory",
};

export function Section({
  id,
  tone = "light",
  eyebrow,
  title,
  description,
  align = "left",
  className,
  children,
}: SectionProps) {
  const isDark = tone === "dark";

  return (
    <section id={id} className={cn("relative scroll-mt-24 overflow-hidden py-20 sm:py-28", TONE_CLASSES[tone])}>
      {isDark ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(44rem_24rem_at_85%_0%,rgba(198,244,50,0.14),transparent_70%),radial-gradient(40rem_26rem_at_0%_100%,rgba(216,234,238,0.1),transparent_70%)]"
        />
      ) : null}
      <div className={cn("relative mx-auto w-full max-w-[1180px] px-6", className)}>
        {title || eyebrow || description ? (
          <Reveal className={cn("mb-12 max-w-2xl space-y-4", align === "center" && "mx-auto text-center")}>
            {eyebrow ? <MonoLabel className={isDark ? "text-lime" : undefined}>{eyebrow}</MonoLabel> : null}
            {title ? <h2 className="text-4xl leading-[1.05] sm:text-5xl">{title}</h2> : null}
            {description ? (
              <p className={cn("text-lg", isDark ? "text-ivory/75" : "text-teal/70")}>{description}</p>
            ) : null}
          </Reveal>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export function Accent({ children }: { children: ReactNode; tone?: "light" | "dark" }) {
  return <Marker>{children}</Marker>;
}
