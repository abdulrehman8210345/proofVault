import "server-only";

import { sendWelcomeEmail } from "@/server/modules/users/users.notifications";

import { inngest } from "../client";
import { userCreated } from "../events";

export const sendWelcomeEmailFn = inngest.createFunction(
  {
    id: "send-welcome-email",
    triggers: [userCreated],
    idempotency: "event.data.userId",
    retries: 3,
  },
  async ({ event, step }) => {
    await step.run("send-email", () => sendWelcomeEmail(event.data.userId));
    return { userId: event.data.userId };
  },
);
