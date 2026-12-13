const LOCALE = "en-GB";

type DateInput = Date | string | null | undefined;

function toDate(value: DateInput): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: DateInput, fallback = "-"): string {
  const date = toDate(value);
  return date
    ? date.toLocaleDateString(LOCALE, { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" })
    : fallback;
}

export function formatTimestampDate(value: DateInput, timeZone?: string, fallback = "-"): string {
  const date = toDate(value);
  return date
    ? date.toLocaleDateString(LOCALE, { timeZone, day: "numeric", month: "short", year: "numeric" })
    : fallback;
}

export function formatDateTime(value: DateInput, fallback = "-"): string {
  const date = toDate(value);
  return date
    ? date.toLocaleString(LOCALE, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : fallback;
}

const BYTE_UNITS = ["B", "KB", "MB", "GB"] as const;

export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }

  return `${unit === 0 ? value : value.toFixed(1)} ${BYTE_UNITS[unit]}`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
