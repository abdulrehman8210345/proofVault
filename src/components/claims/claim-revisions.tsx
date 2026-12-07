"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/app/panel";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { ClaimDetail } from "./claim-types";

export function ClaimRevisions({ revisions }: { revisions: ClaimDetail["revisions"] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (revisions.length === 0) return null;

  const newestFirst = [...revisions].reverse();

  return (
    <Panel className="p-5 sm:p-6">
      <h2 className="mb-3 font-heading text-lg font-semibold">Letter history</h2>
      <ul className="divide-y divide-teal/10">
        {newestFirst.map((revision) => {
          const open = openId === revision.id;
          return (
            <li key={revision.id} className="py-2">
              <button
                type="button"
                onClick={() => setOpenId(open ? null : revision.id)}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-3 rounded-lg py-1.5 text-left text-sm hover:text-teal"
              >
                <span>
                  Version {revision.version} · {revision.author === "AI" ? "Drafted by AI" : "Edited by you"}
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {formatDateTime(revision.createdAt)}
                  <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
                </span>
              </button>
              {open ? (
                <div className="mt-2 space-y-2 rounded-xl bg-muted/50 p-4">
                  <p className="text-sm font-medium break-words">{revision.subject}</p>
                  <p className="text-sm break-words whitespace-pre-wrap">{revision.body}</p>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
