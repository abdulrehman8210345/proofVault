import { EVIDENCE_EVENT_LABELS } from "@/lib/labels";

import type { TimelineEvent } from "./timeline-types";

const MAX_CHANGES_SHOWN = 3;

function humanize(key: string): string {
  const spaced = key.replace(/([A-Z])/g, " $1").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function show(value: unknown): string {
  return value === null || value === undefined || value === "" ? "empty" : String(value);
}

function describeChanges(changes: unknown): string | null {
  if (typeof changes !== "object" || changes === null) return null;

  const entries = Object.entries(changes as Record<string, { from?: unknown; to?: unknown }>);
  if (entries.length === 0) return null;

  const shown = entries
    .slice(0, MAX_CHANGES_SHOWN)
    .map(([field, change]) => `${humanize(field)}: ${show(change.from)} to ${show(change.to)}`);
  const extra = entries.length - shown.length;
  return extra > 0 ? `${shown.join("; ")}; and ${extra} more` : shown.join("; ");
}

export type EventDescription = { title: string; detail: string | null };

export function describeEvent(event: TimelineEvent): EventDescription {
  const label = event.subjectLabel;
  const payload = event.payload;
  const base = EVIDENCE_EVENT_LABELS[event.type];

  switch (event.type) {
    case "DOCUMENT_UPLOADED":
      return { title: label ? `Uploaded ${label}` : base, detail: null };
    case "DOCUMENT_VERIFIED":
      return {
        title: label ? `Confirmed ${label}` : base,
        detail: payload.trigger === "manual" ? "Checked on request" : "Checked after upload",
      };
    case "DOCUMENT_DELETED":
      return {
        title: label ? `Deleted ${label}` : base,
        detail: payload.reason === "upload_abandoned" ? "The upload was never finished" : null,
      };
    case "ITEM_CREATED":
      return {
        title: `Added ${typeof payload.name === "string" ? payload.name : (label ?? "an item")}`,
        detail: payload.manual === true ? "Entered by hand" : "Created from a document",
      };
    case "ITEM_FIELD_CHANGED":
      return { title: label ? `Updated ${label}` : base, detail: describeChanges(payload.changes) };
    case "CHAIN_VERIFIED":
      return {
        title: payload.result === "ok" ? "Timeline verified, no changes found" : "Timeline verification found a problem",
        detail:
          typeof payload.eventsChecked === "number" ? `${payload.eventsChecked} events checked` : null,
      };
    case "REPORT_GENERATED":
      return { title: label ? `Evidence report for ${label}` : base, detail: null };
    default:
      return { title: base, detail: label };
  }
}
