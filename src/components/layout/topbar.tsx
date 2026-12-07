import { Suspense } from "react";

import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { UploadButton } from "@/components/upload/upload-button";
import { Skeleton } from "@/components/ui/skeleton";

import { TopbarTitle } from "./topbar-title";
import { UserMenu } from "./user-menu";

export function Topbar() {
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b border-teal/10 bg-background/85 px-4 backdrop-blur-md">
      <SidebarTrigger className="text-muted-foreground hover:bg-lime/60 hover:text-teal" />
      <Separator orientation="vertical" className="h-4 bg-teal/15" />
      <Suspense fallback={<Skeleton className="h-4 w-20" />}>
        <TopbarTitle />
      </Suspense>
      <div className="ml-auto flex items-center gap-3">
        <UploadButton />
        <Suspense fallback={<Skeleton className="size-9 rounded-full" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
