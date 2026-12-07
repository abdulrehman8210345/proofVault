"use client";

import { Paperclip } from "lucide-react";
import { motion } from "motion/react";

import { DOT_GRID } from "@/components/marketing/box";
import { Pointer } from "@/components/marketing/motion/pointer";
import { useScene } from "@/components/marketing/motion/use-scene";
import { cn } from "@/lib/utils";

const DURATIONS = [700, 900, 1000, 1100, 1000, 1300, 3000] as const;

const LINES = [
  "I am writing about the deposit of 1200 USD for 12 Park Lane, where my tenancy ended on 26 Nov 2026.",
  "The only confirmed difference is a stain on the kitchen wall. I ask for the deposit back, less a fair, itemised deduction for that.",
  "Move-in and move-out photos are attached.",
];

const ATTACHMENTS = ["lease.pdf", "kitchen-move-in.jpg", "kitchen-move-out.jpg"];

export function ClaimScene() {
  const { ref, step } = useScene(DURATIONS);
  const sent = step >= 6;

  return (
    <div ref={ref} className={cn("relative overflow-hidden h-full min-h-[380px] space-y-3 p-5 sm:p-6", DOT_GRID)}>
      <div className="rounded-xl border border-teal/15 bg-[#fffef9] p-4 shadow-soft">
        <p className="font-mono text-[10px] tracking-widest text-teal/55 uppercase">To: Mr Smith, landlord</p>
        <motion.p
          className="mt-1 text-[15px] font-medium"
          initial={false}
          animate={{ opacity: step >= 1 ? 1 : 0 }}
        >
          Subject: Return of deposit, 12 Park Lane
        </motion.p>
        <div className="mt-2.5 space-y-2 text-[14px] leading-snug text-teal/85">
          {LINES.map((line, index) => (
            <motion.p
              key={line}
              initial={false}
              animate={{ opacity: step >= index + 2 ? 1 : 0, y: step >= index + 2 ? 0 : 8 }}
              transition={{ duration: 0.45 }}
            >
              {line}
            </motion.p>
          ))}
        </div>
        <motion.div
          className="mt-3 flex flex-wrap gap-1.5"
          initial={false}
          animate={{ opacity: step >= 4 ? 1 : 0 }}
        >
          {ATTACHMENTS.map((name) => (
            <span key={name} className="inline-flex items-center gap-1 rounded-md border border-teal/20 px-1.5 py-0.5 font-mono text-[10px] text-teal/70">
              <Paperclip className="size-3" aria-hidden />
              {name}
            </span>
          ))}
        </motion.div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-teal/15 bg-card px-3.5 py-3 shadow-sm">
        <span
          className={cn(
            "font-mono text-[11px] tracking-widest uppercase",
            sent ? "text-lime-ink" : "text-teal/60",
          )}
        >
          {sent ? "Sent once · copy to you" : "Waiting for your approval"}
        </span>
        <div className="flex gap-2">
          <span className="rounded-md border border-teal/25 px-3 py-1.5 font-mono text-xs tracking-wide text-teal uppercase">Edit</span>
          <span
            className={cn(
              "relative rounded-md px-3 py-1.5 font-mono text-xs tracking-wide uppercase transition-colors",
              sent ? "bg-lime text-teal" : "bg-teal text-ivory",
            )}
          >
            {sent ? "Sent" : "Approve and send"}
            <Pointer show={step === 5} />
          </span>
        </div>
      </div>

    </div>
  );
}
