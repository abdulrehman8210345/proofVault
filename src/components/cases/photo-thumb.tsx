import { ImageOff, LoaderCircle } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { isPhotoInFlight, type CasePhoto } from "./case-types";

export function PhotoThumb({ photo, className }: { photo: CasePhoto; className?: string }) {
  const unavailable = photo.status === "PENDING_UPLOAD" || photo.status === "FAILED";
  const src = photo.hasThumbnail
    ? `/api/documents/${photo.id}/download?thumb=1&inline=1`
    : `/api/documents/${photo.id}/download?inline=1`;

  return (
    <Link
      href={`/documents/${photo.id}`}
      className={cn(
        "group relative block aspect-square overflow-hidden rounded-xl border border-teal/15 bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        className,
      )}
      aria-label={`Open ${photo.originalFilename}`}
    >
      {unavailable ? (
        <span className="flex size-full items-center justify-center text-muted-foreground">
          <ImageOff className="size-5" aria-hidden />
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- signed storage redirect, not optimisable
        <img src={src} alt={photo.originalFilename} loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" />
      )}
      {isPhotoInFlight(photo.status) && !unavailable ? (
        <span className="absolute right-1 bottom-1 flex items-center gap-1 rounded-full bg-background/90 px-1.5 py-0.5 text-[10px] text-muted-foreground">
          <LoaderCircle className="size-3 animate-spin" aria-hidden />
          Reading
        </span>
      ) : null}
    </Link>
  );
}
