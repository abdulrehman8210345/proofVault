"use client";

import { motion } from "motion/react";

import { DOT_GRID } from "@/components/marketing/box";
import { Pointer } from "@/components/marketing/motion/pointer";
import { useScene } from "@/components/marketing/motion/use-scene";
import { cn } from "@/lib/utils";

const DURATIONS = [700, 800, 800, 900, 1700, 1500, 2800] as const;

const EVENTS = [
  { number: 1, type: "DOCUMENT_UPLOADED", previous: "GENESIS", hash: "a3f9…10c2" },
  { number: 2, type: "ITEM_CREATED", previous: "a3f9…10c2", hash: "7c21…9d4e", editedHash: "b017…ee63" },
  { number: 3, type: "CLAIM_DRAFTED", previous: "7c21…9d4e", hash: "e84b…52aa" },
] as const;

export function TimelineScene() {
  const { ref, step } = useScene(DURATIONS);
  const edited = step >= 5;
  const verified = step >= 4;
  const broken = step >= 6;

  return (
    <div ref={ref} className={cn("relative overflow-hidden h-full min-h-[380px] p-5 sm:p-6", DOT_GRID)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">Evidence timeline</span>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded-md px-2 py-1 font-mono text-[11px] tracking-widest uppercase transition-opacity",
              verified ? "opacity-100" : "opacity-0",
              broken ? "border border-stamp text-stamp-ink" : "bg-lime text-teal",
            )}
          >
            {broken ? "Broken at event 2" : "Intact · 3 events"}
          </span>
          <span className="relative rounded-md border border-teal/30 bg-card px-3 py-1.5 font-mono text-[11px] tracking-widest text-teal uppercase shadow-sm">
            Verify
            <Pointer show={step === 4 || step === 6} />
          </span>
        </div>
      </div>

      <ol className="space-y-0">
        {EVENTS.map((event) => {
          const visible = step >= event.number;
          const isEdited = edited && event.number === 2;
          const isMismatch = broken && event.number === 3;

          return (
            <li key={event.number}>
              {event.number > 1 ? (
                <motion.div
                  className={cn("mx-auto h-3.5 w-px", isMismatch ? "bg-stamp" : "bg-teal/50")}
                  initial={false}
                  animate={{ opacity: visible ? 1 : 0 }}
                />
              ) : null}
              <motion.div
                className={cn(
                  "relative rounded-lg border bg-card px-3.5 py-2.5 shadow-sm",
                  isEdited || isMismatch ? "border-stamp" : "border-teal/15",
                )}
                initial={false}
                animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 12 }}
                transition={{ duration: 0.45 }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs tracking-wide">
                    #{event.number} · {event.type}
                  </span>
                  {isEdited ? (
                    <span className="font-mono text-[10px] tracking-widest text-stamp-ink uppercase">Edited</span>
                  ) : null}
                </div>
                <div className="mt-1.5 flex flex-wrap justify-between gap-x-4 font-mono text-[11px] text-teal/65">
                  <span>
                    links to {event.previous}
                    {isMismatch ? <span className="text-stamp-ink"> ≠ b017…ee63</span> : null}
                  </span>
                  <span className={cn(isEdited && "font-medium text-stamp-ink")}>
                    fingerprint {isEdited && "editedHash" in event ? event.editedHash : event.hash}
                  </span>
                </div>
                {event.number === 2 ? <Pointer show={step === 5} /> : null}
              </motion.div>
            </li>
          );
        })}
      </ol>

    </div>
  );
}
