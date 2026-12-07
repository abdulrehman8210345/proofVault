import "server-only";

import exifr from "exifr";
import sharp from "sharp";

import { COMPARISON_IMAGE_MAX_EDGE } from "@/lib/constants";

const THUMBNAIL_MAX_EDGE = 480;
const COMPARISON_JPEG_QUALITY = 80;
const THUMBNAIL_QUALITY = 75;
const EARLIEST_PLAUSIBLE_YEAR = 1990;
const MILLISECONDS_PER_DAY = 86_400_000;

function isPlausibleCaptureDate(value: unknown, now: Date): value is Date {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return false;

  const isTooOld = value.getUTCFullYear() < EARLIEST_PLAUSIBLE_YEAR;
  const isInTheFuture = value.getTime() > now.getTime() + MILLISECONDS_PER_DAY;
  return !isTooOld && !isInTheFuture;
}

export async function readCapturedAt(
  bytes: Uint8Array,
  now: Date = new Date(),
): Promise<Date | null> {
  try {
    const tags = (await exifr.parse(bytes, { pick: ["DateTimeOriginal", "CreateDate"] })) as
      | { DateTimeOriginal?: unknown; CreateDate?: unknown }
      | undefined;

    const taken = tags?.DateTimeOriginal ?? tags?.CreateDate;
    return isPlausibleCaptureDate(taken, now) ? taken : null;
  } catch {
    return null;
  }
}

export function createThumbnail(bytes: Uint8Array): Promise<Buffer> {
  return sharp(bytes)
    .rotate()
    .resize({ width: THUMBNAIL_MAX_EDGE, height: THUMBNAIL_MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: THUMBNAIL_QUALITY })
    .toBuffer();
}

export function createComparisonImage(bytes: Uint8Array): Promise<Buffer> {
  return sharp(bytes)
    .rotate()
    .resize({
      width: COMPARISON_IMAGE_MAX_EDGE,
      height: COMPARISON_IMAGE_MAX_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: COMPARISON_JPEG_QUALITY })
    .toBuffer();
}
