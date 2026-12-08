"use client";

import { motion } from "motion/react";

import { DOT_GRID } from "@/components/marketing/box";
import { useScene } from "@/components/marketing/motion/use-scene";
import { cn } from "@/lib/utils";

const DURATIONS = [700, 1500, 550, 550, 550, 800, 600, 2800] as const;

const RECEIPT_LINES = [
  "APPLE STORE · FIFTH AVE",
  "------------------------",
  "MACBOOK PRO 14",
  "1 x 1,999.00",
  "------------------------",
  "TOTAL      1,999.00 USD",
  "DATE       2026-06-01",
  "WARRANTY   12 MONTHS",
  "RETURNS    30 DAYS",
];

const FIELDS = [
  { label: "Merchant", value: "Apple Store, Fifth Ave" },
  { label: "Purchased", value: "1 Jun 2026" },
  { label: "Total", value: "1,999.00 USD" },
  { label: "Warranty ends", value: "1 Jun 2027", note: "12 months, calculated", mark: true },
  { label: "Return window", value: "Closed 1 Jul 2026", note: "30 days, calculated" },
] as const;

const ZIGZAG = (() => {
  const points = ["0 0", "100% 0"];
  const teeth = 18;
  for (let tooth = teeth; tooth >= 0; tooth -= 1) {
    points.push(`${(tooth / teeth) * 100}% ${tooth % 2 === 0 ? "calc(100% - 9px)" : "100%"}`);
  }
  return `polygon(${points.join(",")})`;
})();

export function UploadScene() {
  const { ref, step } = useScene(DURATIONS);

  return (
    <div ref={ref} className={cn("relative overflow-hidden grid h-full min-h-[380px] gap-5 p-5 sm:grid-cols-[0.9fr_1.1fr] sm:p-6", DOT_GRID)}>
      <div className="relative flex items-start justify-center">
        <motion.div
          className="relative w-full max-w-[250px] drop-shadow-[0_6px_10px_rgba(11,79,92,0.18)]"
          animate={{ opacity: step >= 1 ? 1 : 0, y: step >= 1 ? 0 : 24, rotate: step >= 1 ? -1.5 : 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="bg-[#fffef9] px-4 pt-5 pb-9 font-mono text-[11px] leading-[1.7] text-teal/85" style={{ clipPath: ZIGZAG }}>
            {RECEIPT_LINES.map((line, index) => (
              <p key={index} className="whitespace-pre">
                {line}
              </p>
            ))}
          </div>
          <motion.div
            className="absolute right-0 left-0 h-0.5 bg-lime shadow-[0_0_12px_2px_rgba(198,244,50,0.8)]"
            initial={false}
            animate={{ top: step === 1 ? "92%" : "0%", opacity: step === 1 ? 1 : 0 }}
            transition={{ duration: step === 1 ? 1.3 : 0, ease: "linear" }}
          />
        </motion.div>
      </div>

      <div className="flex flex-col justify-center">
        <p className="mb-3 font-mono text-[11px] tracking-widest text-teal/60 uppercase">Read from the receipt · check these</p>
        <div className="overflow-hidden rounded-xl border border-teal/15 bg-card shadow-soft">
          {FIELDS.map((field, index) => (
            <motion.div
              key={field.label}
              className="flex items-baseline justify-between gap-3 border-b border-teal/15 px-3.5 py-2.5 last:border-b-0"
              initial={false}
              animate={{ opacity: step >= index + 2 ? 1 : 0, x: step >= index + 2 ? 0 : 12 }}
              transition={{ duration: 0.4 }}
            >
              <span className="font-mono text-[11px] tracking-wide text-teal/60 uppercase">{field.label}</span>
              <span className="text-right text-[15px]">
                <span className={cn("mark" in field && field.mark && "bg-lime px-1")}>{field.value}</span>
                {"note" in field ? <span className="mt-0.5 block font-mono text-[10px] text-teal/50 uppercase">{field.note}</span> : null}
              </span>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="mt-4 inline-flex w-fit -rotate-2 items-center rounded-sm border-2 border-stamp px-3 py-1 font-mono text-xs tracking-widest text-stamp-ink uppercase"
          initial={false}
          animate={{ opacity: step >= 7 ? 1 : 0, scale: step >= 7 ? 1 : 1.4 }}
          transition={{ duration: 0.25 }}
        >
          Item created · 2 reminders set
        </motion.div>
      </div>
    </div>
  );
}
