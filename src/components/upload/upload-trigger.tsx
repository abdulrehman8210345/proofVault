"use client";

import type { ReactNode } from "react";

import { useUiStore } from "@/stores/ui-store";

export function UploadTrigger({ className, children }: { className?: string; children: ReactNode }) {
  const openSheet = useUiStore((state) => state.openUploadSheet);

  return (
    <button type="button" className={className} onClick={() => openSheet()}>
      {children}
    </button>
  );
}
