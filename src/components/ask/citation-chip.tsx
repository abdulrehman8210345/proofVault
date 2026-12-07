"use client";

import { FileText } from "lucide-react";
import Link from "next/link";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import type { AskCitation } from "./ask-types";

export function citationHref(citation: AskCitation): string {
  const base = `/documents/${citation.documentId}`;
  return citation.pageNumber ? `${base}?page=${citation.pageNumber}` : base;
}

export function CitationChip({ citation }: { citation: AskCitation }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal/10 px-1.5 align-baseline font-mono text-[10px] text-teal transition-colors hover:bg-lime focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          aria-label={`Source ${citation.marker}`}
        >
          {citation.marker}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-3 text-sm">
        <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">
          Source {citation.marker}
          {citation.pageNumber ? ` · page ${citation.pageNumber}` : ""}
        </p>
        <p className="leading-relaxed text-muted-foreground">{citation.preview}</p>
        <Link
          href={citationHref(citation)}
          className="inline-flex items-center gap-1.5 font-medium text-teal underline-offset-4 hover:underline"
        >
          <FileText className="size-4" aria-hidden />
          Open document
        </Link>
      </PopoverContent>
    </Popover>
  );
}
