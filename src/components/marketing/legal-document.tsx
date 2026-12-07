import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Reveal } from "./motion/reveal";
import { LegalToc } from "./legal-toc";
import { PageIntro } from "./page-intro";

type LegalSection = { heading: string; content: ReactNode };
type Highlight = { icon: LucideIcon; title: string; text: string };

type LegalDocumentProps = {
  eyebrow: string;
  title: string;
  updated: string;
  intro: string;
  highlights: Highlight[];
  sections: LegalSection[];
  related: { href: string; label: string; text: string };
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function LegalDocument({ eyebrow, title, updated, intro, highlights, sections, related }: LegalDocumentProps) {
  const items = sections.map(({ heading }) => ({ id: slugify(heading), label: heading }));

  return (
    <>
      <PageIntro
        eyebrow={eyebrow}
        title={title}
        description={intro}
        meta={
          <span className="inline-flex items-center gap-2 rounded-full border border-teal/15 bg-card/80 px-3.5 py-1.5 font-mono text-xs tracking-widest text-teal/70 uppercase shadow-soft">
            <span aria-hidden className="size-1.5 rounded-full bg-lime ring-4 ring-lime/40" />
            Last updated {updated}
          </span>
        }
      />

      <section className="bg-gradient-to-b from-background via-mint/40 to-background py-14 sm:py-20">
        <div className="mx-auto w-full max-w-[1180px] space-y-14 px-6">
          <ul className="grid gap-4 md:grid-cols-3">
            {highlights.map(({ icon: Icon, title: highlightTitle, text }, index) => (
              <Reveal key={highlightTitle} delay={index * 0.07}>
                <li className="h-full space-y-3 rounded-2xl border border-teal/15 bg-card p-6 shadow-soft">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-lime/70 text-teal">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h2 className="text-xl">{highlightTitle}</h2>
                  <p className="text-[15px] text-teal/70">{text}</p>
                </li>
              </Reveal>
            ))}
          </ul>

          <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
            <aside className="hidden lg:block">
              <div className="sticky top-24">
                <LegalToc items={items} />
              </div>
            </aside>

            <div className="space-y-5">
              {sections.map(({ heading, content }, index) => (
                <Reveal key={heading}>
                  <section
                    id={items[index].id}
                    className="scroll-mt-28 rounded-2xl border border-teal/15 bg-card p-6 shadow-soft sm:p-8"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lime font-mono text-xs text-teal">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <h2 className="text-2xl sm:text-3xl">{heading}</h2>
                    </div>
                    <div className="mt-5 max-w-[68ch] space-y-3.5 text-[16.5px] leading-relaxed text-teal/80 sm:pl-11 [&_a]:font-medium [&_a]:text-teal [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-medium [&_strong]:text-teal [&_ul]:space-y-2">
                      {content}
                    </div>
                  </section>
                </Reveal>
              ))}

              <Reveal>
                <Link
                  href={related.href}
                  className="group flex items-center justify-between gap-6 rounded-2xl bg-gradient-to-br from-teal to-[#083f4b] p-6 text-ivory shadow-lift transition hover:-translate-y-0.5 sm:p-8"
                >
                  <span className="space-y-1">
                    <span className="block font-mono text-xs tracking-widest text-lime uppercase">Also read</span>
                    <span className="block text-2xl">{related.label}</span>
                    <span className="block text-ivory/70">{related.text}</span>
                  </span>
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-lime text-teal shadow-glow transition-transform group-hover:translate-x-1">
                    <ArrowRight className="size-5" aria-hidden />
                  </span>
                </Link>
              </Reveal>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
