"use client";

import { LoaderCircle, Upload } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { useUiStore } from "@/stores/ui-store";
import { useUploadStore } from "@/stores/upload-store";

type UploadButtonProps = Omit<ComponentProps<typeof Button>, "onClick"> & { label?: string };

export function UploadButton({ label = "Upload", className, ...props }: UploadButtonProps) {
  const openSheet = useUiStore((state) => state.openUploadSheet);
  const active = useUploadStore(
    (state) =>
      state.queue.filter((entry) => entry.status !== "done" && entry.status !== "duplicate" && entry.status !== "error").length,
  );

  return (
    <Button className={className ?? "h-9 rounded-full px-4"} onClick={() => openSheet()} {...props}>
      {active > 0 ? <LoaderCircle className="animate-spin" aria-hidden /> : <Upload aria-hidden />}
      <span>{active > 0 ? `${active} uploading` : label}</span>
    </Button>
  );
}
