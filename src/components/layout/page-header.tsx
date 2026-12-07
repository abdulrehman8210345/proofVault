import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1.5">
        {eyebrow ? (
          <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{eyebrow}</p>
        ) : null}
        <h1 className="text-3xl leading-tight sm:text-4xl">{title}</h1>
        {description ? <p className="max-w-xl text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
