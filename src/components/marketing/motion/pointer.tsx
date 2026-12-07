"use client";

import { motion } from "motion/react";

export function Pointer({ show }: { show: boolean }) {
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-1/2 z-20"
      initial={false}
      animate={{ opacity: show ? 1 : 0, x: show ? 2 : 60, y: show ? 4 : 56 }}
      transition={{ duration: show ? 0.75 : 0.2, ease: "easeOut" }}
    >
      <svg width="26" height="26" viewBox="0 0 24 24" className="drop-shadow-md">
        <path d="M5 3l14 8-6 1.8L10.5 19 5 3z" fill="#0b4f5c" stroke="#f4efe3" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </motion.span>
  );
}
