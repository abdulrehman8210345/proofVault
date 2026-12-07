"use client";

import { CalendarClock, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

import { AskChatDemo, type ChatScenario } from "./ask-chat-demo";

export function HeroVisual({ scenarios }: { scenarios: ChatScenario[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end start"] });
  const chatY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const deadlineY = useTransform(scrollYProgress, [0, 1], [10, -90]);
  const verifiedY = useTransform(scrollYProgress, [0, 1], [-10, 120]);

  return (
    <div ref={ref} className="relative">
      <motion.div style={{ y: reduced ? 0 : chatY }}>
        <AskChatDemo scenarios={scenarios} />
      </motion.div>

      <motion.div
        aria-hidden
        className="absolute top-8 -left-6 hidden w-56 rounded-xl border border-teal/15 bg-card p-3.5 shadow-lift sm:block xl:-left-14"
        style={{ y: reduced ? 0 : deadlineY }}
      >
        <p className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-teal/60 uppercase">
          <CalendarClock className="size-3.5 text-lime-ink" />
          Reminder
        </p>
        <p className="mt-1.5 text-sm leading-snug">Warranty ends in 30 days: MacBook Pro 14</p>
      </motion.div>

      <motion.div
        aria-hidden
        className="absolute -right-3 -bottom-8 hidden items-center gap-2.5 rounded-xl border border-teal/15 bg-teal px-3.5 py-3 text-ivory shadow-lift sm:flex xl:-right-8"
        style={{ y: reduced ? 0 : verifiedY }}
      >
        <span className="flex size-8 items-center justify-center rounded-lg bg-lime text-teal">
          <ShieldCheck className="size-4" />
        </span>
        <span>
          <span className="block font-mono text-[10px] tracking-widest text-lime uppercase">Hash verified</span>
          <span className="block font-mono text-xs text-ivory/80">9c4e1a…f07b</span>
        </span>
      </motion.div>
    </div>
  );
}
