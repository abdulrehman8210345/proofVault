"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type WordProps = {
  progress: MotionValue<number>;
  range: [number, number];
  reduced: boolean;
  children: ReactNode;
};

function Word({ progress, range, reduced, children }: WordProps) {
  const opacity = useTransform(progress, range, [0.16, 1]);

  return (
    <motion.span className="mr-[0.26em] inline-block" style={{ opacity: reduced ? 1 : opacity }}>
      {children}
    </motion.span>
  );
}

type ScrollWordsProps = { text: string; className?: string };

export function ScrollWords({ text, className }: ScrollWordsProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.88", "end 0.5"] });
  const words = text.split(" ");

  return (
    <p ref={ref} className={cn(className)}>
      {words.map((word, index) => (
        <Word
          key={`${word}-${index}`}
          progress={scrollYProgress}
          range={[index / words.length, (index + 1) / words.length]}
          reduced={reduced}
        >
          {word}
        </Word>
      ))}
    </p>
  );
}
