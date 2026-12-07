"use client";

import { motion, useInView } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
};

const BELOW_FOLD_MARGIN_PX = 80;

export function Reveal({ children, delay = 0, y = 18, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const inView = useInView(ref, { once: true, margin: "0px 0px -80px 0px" });

  useEffect(() => {
    const element = ref.current;
    if (element && element.getBoundingClientRect().top > window.innerHeight - BELOW_FOLD_MARGIN_PX) {
      setArmed(true);
    }
  }, []);

  const hidden = armed && !inView;

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={false}
      animate={hidden ? { opacity: 0, y } : { opacity: 1, y: 0 }}
      transition={hidden ? { duration: 0 } : { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Marker({ children, delay = 0.25 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.span
      className="bg-gradient-to-r from-lime to-lime bg-no-repeat [box-decoration-break:clone] px-[0.12em] text-teal"
      initial={{ backgroundSize: "0% 82%" }}
      whileInView={{ backgroundSize: "100% 82%" }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ backgroundPosition: "0 82%" }}
    >
      {children}
    </motion.span>
  );
}
