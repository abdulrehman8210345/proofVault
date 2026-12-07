import { Check, type LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";

import { Panel } from "./panel";

type ComingSoonProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  features: string[];
};

export function ComingSoon({ title, description, icon: Icon, features }: ComingSoonProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Panel className="overflow-hidden">
        <div className="grid gap-8 p-8 sm:p-10 lg:grid-cols-[auto_1fr] lg:gap-12">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-lime text-teal shadow-glow">
            <Icon className="size-7" aria-hidden />
          </span>
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">Being built</p>
              <h2 className="text-2xl">This page is not ready yet</h2>
            </div>
            <ul className="space-y-2.5">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-teal/80">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-lime/70">
                    <Check className="size-3 text-teal" aria-hidden />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Panel>
    </>
  );
}
