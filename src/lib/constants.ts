export const EMBEDDING_DIMENSIONS = 768;

export const SIGN_IN_PATH = "/sign-in";
export const DEFAULT_SIGNED_IN_PATH = "/dashboard";

export const PROTECTED_PATH_PREFIXES = [
  "/dashboard",
  "/vault",
  "/documents",
  "/cases",
  "/claims",
  "/ask",
  "/timeline",
  "/reminders",
  "/billing",
  "/settings",
  "/account-deletion",
] as const;

export const LIFETIME_PERIOD_KEY = "lifetime";

export const MAX_CLARIFICATIONS = 2;
export const MAX_REDRAFTS = 2;
export const MAX_CLARIFICATION_ANSWER_CHARACTERS = 1000;
export const MAX_LETTER_BODY_CHARACTERS = 6000;
export const MAX_ROOMS_PER_CASE = 30;
export const MAX_PAIRS_PER_ROOM = 3;
export const COMPARISON_MAX_CONCURRENCY = 2;
export const MIN_FINDING_CONFIDENCE = 0.5;
export const COMPARISON_IMAGE_MAX_EDGE = 1280;
export const GROQ_VISION_MAX_OUTPUT_TOKENS = 900;
export const MAX_CLAIM_ATTACHMENT_BYTES = 20 * 1024 * 1024;

export const REMINDER_OFFSETS_DAYS = [30, 7, 1] as const;

export const REVIEW_CONFIDENCE_THRESHOLD = 0.7;

export const AI_CALL_TIMEOUT_MS = 40_000;

export const ASK_FIRST_TOKEN_TIMEOUT_MS = 15_000;
export const ASK_STEP_TIMEOUT_MS = 15_000;
export const ASK_HISTORY_MESSAGES = 4;
export const MAX_QUERY_REWRITES = 1;

export const CHECKOUT_SESSION_MINUTES = 31;

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_FILES_PER_BATCH = 10;

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "message/rfc822",
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const FREE_PLAN_LIMITS = {
  documents: 30,
  aiQuestionsPerDay: 10,
  cases: 1,
  claimDrafts: 1,
  comparisonRooms: 1,
} as const;

export const DISPUTE_PACK_BONUS = {
  documents: 100,
  aiQuestionsPerDay: 50,
  cases: 1,
  claimDrafts: 1,
} as const;

export const MAX_INBOUND_EMAIL_BYTES = 25 * 1024 * 1024;
export const MAX_INBOUND_EMAILS_PER_DAY = 50;
export const INBOUND_SIGNATURE_TOLERANCE_MS = 5 * 60 * 1000;

export const ACCOUNT_DELETION_GRACE_DAYS = 7;
export const DATA_EXPORT_LINK_TTL_SECONDS = 24 * 60 * 60;
export const MAX_DISPLAY_NAME_CHARACTERS = 80;

export const ABANDONED_UPLOAD_HOURS = 24;
export const MAX_ABANDONED_UPLOADS_PER_RUN = 200;
