"use client";

import { Camera, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import { ACCEPT_ATTRIBUTE, checkFiles } from "@/lib/upload/validate-files";
import { cn } from "@/lib/utils";
import { useUploadStore, type UploadTarget } from "@/stores/upload-store";

type UploadDropzoneProps = { target?: UploadTarget; compact?: boolean; className?: string };

export function UploadDropzone({ target, compact = false, className }: UploadDropzoneProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const enqueue = useUploadStore((state) => state.enqueue);
  const queued = useUploadStore((state) => state.queue.length);

  function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const { accepted, rejected } = checkFiles(Array.from(list), queued);

    for (const { name, reason } of rejected) toast.error(`${name}: ${reason}`);
    if (accepted.length > 0) enqueue(accepted, target);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 text-center transition-colors",
        compact ? "py-8" : "py-12",
        dragging ? "border-teal bg-lime/25" : "border-teal/30 bg-card/60",
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-xl bg-teal/10 text-teal">
        <UploadCloud className="size-5" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="font-medium">Drop files here, or choose them</p>
        <p className="text-sm text-muted-foreground">
          PDF, JPG, PNG, WebP or .eml, up to {formatBytes(MAX_UPLOAD_BYTES)} each.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" className="h-10 rounded-full px-5" onClick={() => fileInput.current?.click()}>
          Choose files
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-full px-5 md:hidden"
          onClick={() => cameraInput.current?.click()}
        >
          <Camera aria-hidden />
          Take a photo
        </Button>
      </div>
      <input
        ref={fileInput}
        type="file"
        multiple
        accept={ACCEPT_ATTRIBUTE}
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose files to upload"
        data-testid="upload-file-input"
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-label="Take a photo to upload"
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </div>
  );
}
