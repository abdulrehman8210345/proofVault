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
] as const;
