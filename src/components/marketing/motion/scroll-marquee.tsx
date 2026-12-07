"use client";

import { FileText, Home, Image as ImageIcon, Mail, NotebookText, ReceiptText, ScrollText, type LucideIcon } from "lucide-react";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { useRef } from "react";

import { cn } from "@/lib/utils";

const ITEMS: { icon: LucideIcon; label: string }[] = [
  { icon: ReceiptText, label: "Receipts" },
  { icon: FileText, label: "Warranty cards" },
  { icon: Home, label: "Leases" },
  { icon: ImageIcon, label: "Move-in photos" },
  { icon: Mail, label: "Forwarded emails" },
  { icon: ScrollText, label: "Invoices" },
  { icon: NotebookText, label: "Manuals" },
];

const COPIES = 4;

function wrap(min: number, max: number, value: number): number {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
}

function Chip({ icon: Icon, label, dim }: { icon: LucideIcon; label: string; dim: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-3 rounded-full border py-2.5 pr-6 pl-2.5 text-lg font-medium tracking-[-0.02em] whitespace-nowrap sm:text-xl",
        dim
          ? "border-ivory/12 bg-ivory/[0.03] text-ivory/60"
          : "border-ivory/20 bg-ivory/[0.08] text-ivory shadow-[0_8px_24px_-12px_rgba(0,0,0,0.5)]",
      )}
    >
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-full",
          dim ? "bg-ivory/10 text-ivory/70" : "bg-lime text-teal",
        )}
      >
        <Icon className="size-[18px]" aria-hidden />
      </span>
      {label}
    </span>
  );
}

type RowProps = { direction: 1 | -1; speed: number; dim: boolean; offset?: number };

function MarqueeRow({ direction, speed, dim, offset = 0 }: RowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = Boolean(useReducedMotion());
  const baseX = useMotionValue(offset);
  const heading = useRef<1 | -1>(direction);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(velocity, { damping: 50, stiffness: 400 });
  const boost = useTransform(smoothVelocity, [0, 1200], [0, 2.2], { clamp: false });

  useAnimationFrame((_, delta) => {
    if (reduced || !inView) return;

    const push = boost.get();
    if (push < -0.05) heading.current = (-direction) as 1 | -1;
    else if (push > 0.05) heading.current = direction;

    const base = heading.current * speed * (delta / 1000);
    baseX.set(baseX.get() + base + base * Math.abs(push));
  });

  const x = useTransform(baseX, (value) => `${wrap(-100 / COPIES, 0, value)}%`);

  return (
    <div ref={ref} className="flex overflow-hidden">
      <motion.div className="flex w-max" style={{ x }}>
        {Array.from({ length: COPIES }, (_, copy) => (
          <div key={copy} className="flex shrink-0 items-center gap-4 pr-4">
            {ITEMS.map((item) => (
              <Chip key={`${copy}-${item.label}`} icon={item.icon} label={item.label} dim={dim} />
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

export function ScrollMarquee() {
  const reduced = Boolean(useReducedMotion());
  const { scrollY } = useScroll();
  const smoothVelocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const skewX = useTransform(smoothVelocity, [-2000, 0, 2000], [4, 0, -4]);

  return (
    <div
      role="img"
      aria-label="Receipts, warranty cards, leases, move-in photos, forwarded emails, invoices and manuals"
      className="relative overflow-hidden bg-teal py-9"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_16rem_at_85%_0%,rgba(198,244,50,0.14),transparent_70%),radial-gradient(34rem_16rem_at_0%_100%,rgba(216,234,238,0.1),transparent_70%)]"
      />
      <motion.div
        aria-hidden
        className="relative space-y-4 [mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent)]"
        style={{ skewX: reduced ? 0 : skewX }}
      >
        <MarqueeRow direction={-1} speed={0.9} dim={false} />
        <MarqueeRow direction={1} speed={0.7} dim offset={-12} />
      </motion.div>
    </div>
  );
}
