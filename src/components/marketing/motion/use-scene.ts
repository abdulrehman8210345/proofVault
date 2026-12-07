"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export function usePlaying() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reducedMotion = Boolean(useReducedMotion());
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onChange = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return { ref, playing: inView && tabVisible && !reducedMotion, reducedMotion };
}

export function useScene(durations: readonly number[]) {
  const { ref, playing, reducedMotion } = usePlaying();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!playing) return;

    const timer = setTimeout(() => setStep((current) => (current + 1) % durations.length), durations[step]);
    return () => clearTimeout(timer);
  }, [playing, step, durations]);

  return { ref, step: reducedMotion ? durations.length - 1 : step };
}
