import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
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
