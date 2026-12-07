import "server-only";

import { Inngest } from "inngest";

import { SentryMiddleware } from "./sentry-middleware";

export const inngest = new Inngest({ id: "proofvault", middleware: [SentryMiddleware] });
