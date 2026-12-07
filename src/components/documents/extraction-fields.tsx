import type { ReactNode } from "react";

const HIDDEN_KEYS = new Set(["fieldConfidence", "confidence", "sourcePages"]);

function humanize(key: string): string {
  const spaced = key.replace(/([A-Z])/g, " $1").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function describeLine(line: Record<string, unknown>): string {
  const name = typeof line.name === "string" ? line.name : "Line";
  const model = [line.brand, line.model].filter((part) => typeof part === "string" && part).join(" ");
  const quantity = typeof line.quantity === "number" ? `${line.quantity} ×` : "";
  const price = typeof line.unitPrice === "string" ? line.unitPrice : "";
  return [name, model, [quantity, price].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
}

function renderValue(value: unknown): ReactNode {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number") return String(value);

  if (Array.isArray(value)) {
    if (value.length === 0) return "None";
    return (
      <ul className="list-disc space-y-1 pl-4">
        {value.map((entry, index) => (
          <li key={index}>{isRecord(entry) ? describeLine(entry) : String(entry)}</li>
        ))}
      </ul>
    );
  }

  return null;
}

export function ExtractionFields({ fields }: { fields: Record<string, unknown> }) {
  const rows = Object.entries(fields).filter(
    ([key, value]) => !HIDDEN_KEYS.has(key) && value !== null && value !== undefined && value !== "",
  );

  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing was extracted from this document.</p>;
  }

  return (
    <dl className="divide-y divide-teal/10">
      {rows.map(([key, value]) => (
        <div key={key} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
          <dt className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{humanize(key)}</dt>
          <dd className="text-sm break-words">{renderValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
