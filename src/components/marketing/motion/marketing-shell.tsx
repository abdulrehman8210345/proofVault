"use client";

import { MotionConfig, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import type { ReactNode } from "react";

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-lime"
      style={{ scaleX }}
    />
  );
}

export function MarketingShell({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      {reducedMotion ? null : <ScrollProgress />}
      {children}
    </MotionConfig>
  );
}
