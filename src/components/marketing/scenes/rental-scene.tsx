"use client";

import { Check, X } from "lucide-react";
import { motion } from "motion/react";

import { DOT_GRID } from "@/components/marketing/box";
import { Pointer } from "@/components/marketing/motion/pointer";
import { useScene } from "@/components/marketing/motion/use-scene";
import { cn } from "@/lib/utils";

const DURATIONS = [700, 900, 1100, 1300, 3000] as const;

function RoomPhoto({ stamp, children }: { stamp: string; children?: React.ReactNode }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-teal/15 bg-gradient-to-b from-[#f0e9d6] to-[#e2d9c0] shadow-soft">
      <div className="absolute top-[12%] left-[10%] h-[36%] w-[28%] border-4 border-ivory bg-teal/25" />
      <div className="absolute top-[12%] right-[12%] h-[30%] w-[14%] bg-teal/10" />
      <div className="absolute right-0 bottom-0 left-0 h-[30%] bg-teal/20" />
      {children}
      <span className="absolute bottom-1.5 left-2 font-mono text-[10px] tracking-wider text-stamp-ink">{stamp}</span>
    </div>
  );
}

export function RentalScene() {
  const { ref, step } = useScene(DURATIONS);
  const confirmed = step >= 3;

  return (
    <div ref={ref} className={cn("relative overflow-hidden h-full min-h-[380px] space-y-4 p-5 sm:p-6", DOT_GRID)}>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">Kitchen · move-in vs move-out</span>
        <span className="font-mono text-[10px] tracking-widest text-teal/50 uppercase">Sample photos</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <RoomPhoto stamp="MOVE-IN  02 NOV 2025" />
        <RoomPhoto stamp="MOVE-OUT  26 NOV 2026">
          <div className="absolute top-[46%] right-[20%] h-[16%] w-[22%] rounded-full bg-amber-900/45 blur-[2px]" />
          <motion.div
            className="absolute top-[34%] right-[10%] size-[40%] rounded-full border-2 border-lime"
            initial={false}
            animate={{ opacity: step >= 1 ? 1 : 0, scale: step >= 1 ? 1 : 1.5 }}
            transition={{ duration: 0.4 }}
          />
          <motion.div
            className="absolute top-[18%] left-[8%] -rotate-6 border-2 border-stamp bg-background/80 px-2 py-0.5 font-mono text-[10px] tracking-widest text-stamp-ink uppercase"
            initial={false}
            animate={{ opacity: step >= 4 ? 1 : 0, scale: step >= 4 ? 1 : 1.5 }}
            transition={{ duration: 0.25 }}
          >
            Confirmed · in letter
          </motion.div>
        </RoomPhoto>
      </div>

      <motion.div
        className="rounded-xl border border-teal/15 bg-card p-3.5 shadow-soft"
        initial={false}
        animate={{ opacity: step >= 2 ? 1 : 0, y: step >= 2 ? 0 : 20 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="font-mono text-[10px] tracking-widest text-teal/60 uppercase">Wall by the window · AI suggestion</p>
        <p className="mt-1 text-[15px]">Dark stain, about 20 cm wide. Not visible in the move-in photo.</p>
        <div className="mt-3 flex gap-2">
          <span
            className={cn(
              "relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs tracking-wide uppercase transition-colors",
              confirmed ? "bg-lime text-teal" : "bg-teal text-ivory",
            )}
          >
            <Check className="size-3.5" aria-hidden />
            {confirmed ? "Confirmed" : "Confirm"}
            <Pointer show={step === 3} />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-teal/25 px-3 py-1.5 font-mono text-xs tracking-wide text-teal uppercase">
            <X className="size-3.5" aria-hidden />
            Reject
          </span>
        </div>
      </motion.div>

    </div>
  );
}
