"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useUiStore } from "@/stores/ui-store";
import { useUploadStore } from "@/stores/upload-store";

import { UploadDropzone } from "./upload-dropzone";
import { UploadQueueList } from "./upload-queue-list";

export function UploadSheet() {
  const open = useUiStore((state) => state.uploadSheetOpen);
  const setOpen = useUiStore((state) => state.setUploadSheetOpen);
  const hasDone = useUploadStore((state) => state.queue.some((entry) => entry.status === "done" || entry.status === "duplicate"));
  const clearDone = useUploadStore((state) => state.clearDone);
  const attachTo = useUiStore((state) => state.uploadSheetTarget);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Upload documents</SheetTitle>
          <SheetDescription>
            Receipts, warranties, manuals, leases and photos. Each file is fingerprinted on your device
            before it is uploaded.
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          {attachTo ? (
            <p className="rounded-xl bg-lime/30 px-3 py-2 text-sm">
              Files you add here are attached to <span className="font-medium">{attachTo.label}</span>.
            </p>
          ) : null}
          <UploadDropzone compact target={attachTo?.target} />
          <UploadQueueList />
          <p className="text-xs text-muted-foreground">
            By uploading you agree that your documents are read by AI providers to extract their details. See the{" "}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-teal">
              privacy policy
            </Link>
            .
          </p>
          {hasDone ? (
            <Button variant="ghost" size="sm" onClick={clearDone}>
              Clear finished
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
