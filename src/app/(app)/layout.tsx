import { Suspense, type ReactNode } from "react";

import { SkipLink } from "@/components/layout/skip-link";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SessionGate } from "@/components/layout/session-gate";
import { Topbar } from "@/components/layout/topbar";
import { ChatPanel } from "@/components/chat/chat-panel";
import { TimezoneDetector } from "@/components/layout/timezone-detector";
import { UploadRunner } from "@/components/upload/upload-runner";
import { UploadSheet } from "@/components/upload/upload-sheet";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <SkipLink />
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-background">
        <Topbar />
        <div id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1240px] flex-1 p-4 outline-none md:p-8">
          <Suspense fallback={<PageSkeleton />}>
            <SessionGate>{children}</SessionGate>
          </Suspense>
        </div>
      </SidebarInset>
      <TimezoneDetector />
      <UploadRunner />
      <UploadSheet />
      <Suspense fallback={null}>
        <ChatPanel />
      </Suspense>
    </SidebarProvider>
  );
}
