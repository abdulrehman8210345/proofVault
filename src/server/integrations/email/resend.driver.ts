import "server-only";

import { Resend } from "resend";

import { env } from "@/env";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import type { EmailDriver } from "./email.types";

const logger = createLogger({ module: "email-resend-driver" });

export const resendDriver: EmailDriver = {
  async send(email) {
    if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is required when EMAIL_DRIVER=resend");

    const { data, error } = await new Resend(env.RESEND_API_KEY).emails.send(
      {
        from: env.EMAIL_FROM,
        to: email.to,
        cc: email.cc,
        replyTo: email.replyTo,
        subject: email.subject,
        html: email.html,
        text: email.text,
        attachments: email.attachments,
      },
      { idempotencyKey: email.idempotencyKey },
    );

    if (error) {
      logger.error({ err: error, event: "email.resend_failed" }, "Resend rejected the email");
      throw new ProviderError();
    }

    return { messageId: data?.id ?? null };
  },
};
