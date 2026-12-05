import "server-only";

import { render } from "@react-email/components";
import type { ReactElement } from "react";

import { env } from "@/env";

import { consoleDriver } from "./console.driver";
import type { EmailDriver, OutgoingEmail, SentEmail } from "./email.types";
import { resendDriver } from "./resend.driver";

type SendEmailParams = Omit<OutgoingEmail, "html" | "text"> & {
  template: ReactElement;
};

function selectDriver(): EmailDriver {
  return env.EMAIL_DRIVER === "resend" ? resendDriver : consoleDriver;
}

export async function sendEmail({ template, ...email }: SendEmailParams): Promise<SentEmail> {
  const [html, text] = await Promise.all([
    render(template),
    render(template, { plainText: true }),
  ]);

  return selectDriver().send({ ...email, html, text });
}
