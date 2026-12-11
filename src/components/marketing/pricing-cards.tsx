import { Check } from "lucide-react";
import Link from "next/link";

import { PLANS } from "@/lib/marketing-content";
import { cn } from "@/lib/utils";

import { AuthSwitch } from "./auth-switch";
import { Reveal } from "./motion/reveal";

function planCtaClasses(highlighted: boolean): string {
  return cn(
    "relative mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full text-base font-medium transition duration-200 hover:-translate-y-0.5",
    highlighted
      ? "bg-lime text-teal shadow-glow hover:bg-lime/90"
      : "border border-teal/25 bg-background text-teal shadow-soft hover:border-teal/50",
  );
}

export function PricingCards() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {PLANS.map((plan, index) => (
        <Reveal key={plan.name} delay={index * 0.1}>
          <article
            className={cn(
              "relative flex h-full flex-col overflow-hidden rounded-3xl border p-8 sm:p-10",
              plan.highlighted
                ? "border-teal bg-gradient-to-br from-teal to-[#083f4b] text-ivory shadow-lift"
                : "border-teal/15 bg-card text-foreground shadow-soft",
            )}
          >
            {plan.highlighted ? (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(28rem_16rem_at_100%_0%,rgba(198,244,50,0.22),transparent_70%)]"
              />
            ) : null}
            <div className="relative flex items-center justify-between">
              <p className={cn("font-mono text-xs tracking-widest uppercase", plan.highlighted ? "text-lime" : "text-teal/65")}>
                {plan.name}
              </p>
              {plan.highlighted ? (
                <span className="rounded-full bg-lime px-2.5 py-1 font-mono text-[10px] tracking-widest text-teal uppercase">
                  For claims
                </span>
              ) : null}
            </div>
            <p className="relative mt-5 flex items-baseline gap-3">
              <span className="text-6xl font-medium tracking-[-0.04em]">{plan.price}</span>
              <span className={cn("font-mono text-xs tracking-wide uppercase", plan.highlighted ? "text-ivory/65" : "text-teal/60")}>
                {plan.priceNote}
              </span>
            </p>
            <p className={cn("relative mt-3", plan.highlighted ? "text-ivory/75" : "text-teal/70")}>{plan.description}</p>

            <ul
              className={cn(
                "relative mt-8 flex-1 space-y-3 border-t pt-6 text-[15px]",
                plan.highlighted ? "border-ivory/15" : "border-teal/10",
              )}
            >
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-lime/80 text-teal">
                    <Check className="size-3" aria-hidden />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>

            <AuthSwitch
              signedOut={
                <Link href="/sign-in" className={planCtaClasses(plan.highlighted)}>
                  {plan.cta} <span aria-hidden>▸</span>
                </Link>
              }
              signedIn={
                <Link href={plan.highlighted ? "/billing" : "/dashboard"} className={planCtaClasses(plan.highlighted)}>
                  {plan.highlighted ? "Get the Dispute Pack" : "Open your dashboard"} <span aria-hidden>▸</span>
                </Link>
              }
            />
          </article>
        </Reveal>
      ))}
    </div>
  );
}
