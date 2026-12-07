import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

import { SidebarNav, SidebarNavList } from "./sidebar-nav";
import { SidebarUsage } from "./sidebar-usage";

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border py-3 group-data-[collapsible=icon]:items-center">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="hover:bg-transparent hover:text-sidebar-foreground group-data-[collapsible=icon]:mx-auto">
              <Link href="/dashboard">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[7px] bg-sidebar-primary text-sidebar-primary-foreground group-data-[collapsible=icon]:size-11 group-data-[collapsible=icon]:rounded-xl">
                  <ShieldCheck className="size-[18px] group-data-[collapsible=icon]:size-6" aria-hidden />
                </span>
                <span className="text-[22px] font-bold tracking-[-0.04em]">proofvault</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="py-2">
        <Suspense fallback={<SidebarNavList pathname="" />}>
          <SidebarNav />
        </Suspense>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-2">
        <Suspense fallback={null}>
          <SidebarUsage />
        </Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
