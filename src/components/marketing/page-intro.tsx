import type { ReactNode } from "react";

import { MonoLabel } from "./box";
import { Reveal } from "./motion/reveal";

type PageIntroProps = {
  eyebrow: string;
  title: ReactNode;
  description: string;
  meta?: ReactNode;
};

export function PageIntro({ eyebrow, title, description, meta }: PageIntroProps) {
  return (
    <section className="relative overflow-hidden border-b border-teal/10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(52rem_26rem_at_8%_-20%,rgba(198,244,50,0.3),transparent_65%),radial-gradient(44rem_24rem_at_100%_0%,rgba(216,234,238,0.9),transparent_65%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(11,79,92,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(11,79,92,0.06)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />
      <Reveal className="relative mx-auto w-full max-w-[1180px] space-y-5 px-6 pt-20 pb-16 sm:pt-28">
        <MonoLabel>{eyebrow}</MonoLabel>
        <h1 className="max-w-3xl text-5xl leading-[1.02] sm:text-6xl">{title}</h1>
        <p className="max-w-xl text-lg text-teal/70">{description}</p>
        {meta ? <div className="pt-1">{meta}</div> : null}
      </Reveal>
    </section>
  );
}
