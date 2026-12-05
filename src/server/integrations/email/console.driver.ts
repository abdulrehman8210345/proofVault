import "server-only";

import { createLogger } from "@/server/logger";

import type { EmailDriver } from "./email.types";

const logger = createLogger({ module: "email-console-driver" });

export const consoleDriver: EmailDriver = {
  async send(email) {
    logger.info(
      {
        event: "email.console_sent",
        to: email.to,
        cc: email.cc,
        subject: email.subject,
        attachments: email.attachments?.map((attachment) => attachment.filename),
      },
      `\n${email.text}`,
    );

    return { messageId: null };
  },
};
