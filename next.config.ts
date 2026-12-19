import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

function storageOrigins(): string[] {
  const { STORAGE_ENDPOINT, STORAGE_BUCKET } = process.env;
  if (!STORAGE_ENDPOINT) return [];

  const endpoint = new URL(STORAGE_ENDPOINT);
  return [endpoint.origin, ...(STORAGE_BUCKET ? [`${endpoint.protocol}//${STORAGE_BUCKET}.${endpoint.host}`] : [])];
}

function buildContentSecurityPolicy(): string {
  const storage = storageOrigins();
  const sentry = ["https://*.ingest.sentry.io", "https://*.ingest.us.sentry.io", "https://*.ingest.de.sentry.io"];

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isProduction ? [] : ["'unsafe-eval'"])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https://lh3.googleusercontent.com", ...storage],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...storage, ...sentry, ...(isProduction ? [] : ["ws:", "wss:"])],
    "frame-src": ["'self'", ...storage],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy", value: buildContentSecurityPolicy() },
  ...(isProduction
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  cacheComponents: true,
  serverExternalPackages: ["pino", "pino-pretty", "thread-stream"],
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

const { SENTRY_ORG, SENTRY_PROJECT, SENTRY_AUTH_TOKEN, CI } = process.env;
const canUploadSourceMaps = Boolean(SENTRY_ORG && SENTRY_PROJECT && SENTRY_AUTH_TOKEN);

export default canUploadSourceMaps
  ? withSentryConfig(nextConfig, {
      org: SENTRY_ORG,
      project: SENTRY_PROJECT,
      authToken: SENTRY_AUTH_TOKEN,
      silent: !CI,
      widenClientFileUpload: true,
      errorHandler: (error) => console.warn("Sentry build step failed:", error),
    })
  : nextConfig;
