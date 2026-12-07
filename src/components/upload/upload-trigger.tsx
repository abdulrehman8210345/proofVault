"use client";

import type { ReactNode } from "react";

import { useUiStore } from "@/stores/ui-store";

export function UploadTrigger({ className, children }: { className?: string; children: ReactNode }) {
  const setOpen = useUiStore((state) => state.setUploadSheetOpen);

  return (
    <button type="button" className={className} onClick={() => setOpen(true)}>
      {children}
    </button>
  );
}
