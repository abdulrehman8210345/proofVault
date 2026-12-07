import type { ReactNode } from "react";

import { MarketingShell } from "@/components/marketing/motion/marketing-shell";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <MarketingShell>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </MarketingShell>
  );
}
