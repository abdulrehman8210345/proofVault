import { Suspense, type ReactNode } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SessionGate } from "@/components/layout/session-gate";
import { Topbar } from "@/components/layout/topbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Topbar />
        <div className="flex-1 p-4 md:p-6">
          <Suspense fallback={<PageSkeleton />}>
            <SessionGate>{children}</SessionGate>
          </Suspense>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
