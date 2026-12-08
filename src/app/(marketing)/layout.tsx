import type { ReactNode } from "react";

import { SkipLink } from "@/components/layout/skip-link";
import { MarketingShell } from "@/components/marketing/motion/marketing-shell";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <MarketingShell>
      <SkipLink />
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <SiteFooter />
    </MarketingShell>
  );
}
