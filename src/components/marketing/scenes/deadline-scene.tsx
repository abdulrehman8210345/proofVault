"use client";

import { Mail } from "lucide-react";
import { motion } from "motion/react";

import { DOT_GRID } from "@/components/marketing/box";
import { useScene } from "@/components/marketing/motion/use-scene";
import { cn } from "@/lib/utils";

const DURATIONS = [600, 1900, 800, 3200] as const;

const MARKERS = [
  { left: "7%", label: "Bought", date: "1 Jun 2026", reveal: 1, above: true },
  { left: "79%", label: "Reminder email", date: "2 May 2027", reveal: 2, above: true },
  { left: "93%", label: "Warranty ends", date: "1 Jun 2027", reveal: 1, above: false },
] as const;

export function DeadlineScene() {
  const { ref, step } = useScene(DURATIONS);

  return (
    <div ref={ref} className={cn("relative overflow-hidden flex h-full min-h-[380px] flex-col justify-between p-5 sm:p-6", DOT_GRID)}>
      <div className="relative mt-16 h-24">
        <motion.div
          className="absolute top-1/2 left-[7%] h-0.5 bg-teal/70"
          initial={false}
          animate={{ width: step >= 1 ? "86%" : "0%" }}
          transition={{ duration: step >= 1 ? 1.6 : 0, ease: "easeInOut" }}
        />
        {MARKERS.map(({ left, label, date, reveal, above }) => (
          <motion.div
            key={label}
            className="absolute top-1/2 -translate-x-1/2"
            style={{ left }}
            initial={false}
            animate={{ opacity: step >= reveal ? 1 : 0, scale: step >= reveal ? 1 : 0.6 }}
            transition={{ duration: 0.4, delay: step >= reveal && label === "Warranty ends" ? 1.4 : 0 }}
          >
            <span
              className={cn(
                "block size-3.5 -translate-y-1/2 rotate-45 border-2 border-teal",
                label === "Reminder email" ? "bg-lime" : "bg-background",
              )}
            />
            <span
              className={cn(
                "absolute left-1/2 w-max -translate-x-1/2 text-center",
                above ? "bottom-5" : "top-5",
              )}
            >
              <span className="block font-mono text-[10px] tracking-widest text-teal/60 uppercase">{label}</span>
              <span className="block text-sm font-medium">{date}</span>
            </span>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="mx-auto w-full max-w-sm overflow-hidden rounded-xl border border-teal/15 bg-card shadow-lift"
        initial={false}
        animate={{ opacity: step >= 3 ? 1 : 0, y: step >= 3 ? 0 : 28 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-center gap-2 border-b border-teal/10 bg-background px-3.5 py-2">
          <Mail className="size-3.5 text-teal" aria-hidden />
          <span className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">ProofVault · to you</span>
        </div>
        <div className="space-y-1 px-3.5 py-3">
          <p className="text-[15px] font-medium">Warranty ends in 30 days: MacBook Pro 14</p>
          <p className="text-sm text-teal/70">Ends 1 Jun 2027. Open the item to check your coverage or start a claim.</p>
        </div>
      </motion.div>

      <p className="text-center font-mono text-[10px] tracking-widest text-teal/50 uppercase">
        Dates are calculated by code, never guessed by the AI
      </p>
    </div>
  );
}
