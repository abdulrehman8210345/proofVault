import { Suspense, type ReactNode } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SessionGate } from "@/components/layout/session-gate";
import { Topbar } from "@/components/layout/topbar";
import { ChatPanel } from "@/components/chat/chat-panel";
import { UploadRunner } from "@/components/upload/upload-runner";
import { UploadSheet } from "@/components/upload/upload-sheet";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-background">
        <Topbar />
        <main className="mx-auto w-full max-w-[1240px] flex-1 p-4 md:p-8">
          <Suspense fallback={<PageSkeleton />}>
            <SessionGate>{children}</SessionGate>
          </Suspense>
        </main>
      </SidebarInset>
      <UploadRunner />
      <UploadSheet />
      <Suspense fallback={null}>
        <ChatPanel />
      </Suspense>
    </SidebarProvider>
  );
}
