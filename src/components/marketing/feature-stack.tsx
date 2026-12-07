"use client";

import { Check } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { createRef, useState, type ReactNode, type RefObject } from "react";

import { WindowFrame, type Tint } from "./box";

export type FeatureItem = {
  number: string;
  label: string;
  title: string;
  text: string;
  points: string[];
  tint: Tint;
  windowTitle: string;
  scene: ReactNode;
};

type CardProps = {
  item: FeatureItem;
  index: number;
  ownRef: RefObject<HTMLDivElement | null>;
  nextRef?: RefObject<HTMLDivElement | null>;
  reduced: boolean;
};

function FeatureCard({ item, index, ownRef, nextRef, reduced }: CardProps) {
  const { scrollYProgress } = useScroll({ target: nextRef, offset: ["start end", "start 110px"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);

  return (
    <div ref={ownRef} className="mb-8 lg:sticky lg:top-24" style={{ zIndex: index + 1 }}>
      <motion.article
        className="grid origin-top overflow-hidden rounded-3xl border border-teal/15 bg-card shadow-lift lg:grid-cols-[5fr_7fr]"
        style={reduced || !nextRef ? undefined : { scale }}
      >
        <div className="flex flex-col justify-between gap-10 bg-gradient-to-br from-card to-background p-7 sm:p-10">
          <div className="space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full bg-lime/60 px-3 py-1 font-mono text-[11px] tracking-widest text-teal uppercase">
              <span className="font-medium">{item.number}</span>
              <span aria-hidden className="size-1 rounded-full bg-teal/50" />
              {item.label}
            </p>
            <h3 className="text-3xl leading-[1.08] sm:text-4xl">{item.title}</h3>
            <p className="text-lg text-teal/70">{item.text}</p>
          </div>
          <ul className="space-y-2.5 border-t border-teal/10 pt-5">
            {item.points.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-[15px] text-teal/80">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-lime/70">
                  <Check className="size-3 text-teal" aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <WindowFrame title={item.windowTitle} tint={item.tint}>
          {item.scene}
        </WindowFrame>
      </motion.article>
    </div>
  );
}

export function FeatureStack({ items }: { items: FeatureItem[] }) {
  const reduced = Boolean(useReducedMotion());
  const [refs] = useState(() => items.map(() => createRef<HTMLDivElement>()));

  return (
    <div>
      {items.map((item, index) => (
        <FeatureCard
          key={item.number}
          item={item}
          index={index}
          ownRef={refs[index]}
          nextRef={refs[index + 1]}
          reduced={reduced}
        />
      ))}
    </div>
  );
}
