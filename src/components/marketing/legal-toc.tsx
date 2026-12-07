"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export type TocItem = { id: string; label: string };

export function LegalToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const sections = items
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) setActive(visible[0].target.id);
      },
      { rootMargin: "-18% 0px -70% 0px" },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page" className="rounded-2xl border border-teal/15 bg-card p-3 shadow-soft">
      <p className="px-3 pt-1 pb-3 font-mono text-[11px] tracking-widest text-teal/55 uppercase">On this page</p>
      <ol className="space-y-0.5">
        {items.map(({ id, label }, index) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              className={cn(
                "flex items-baseline gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                active === id ? "bg-lime/70 font-medium text-teal" : "text-teal/70 hover:bg-lime/30 hover:text-teal",
              )}
            >
              <span className="font-mono text-[11px] text-teal/50">{String(index + 1).padStart(2, "0")}</span>
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
