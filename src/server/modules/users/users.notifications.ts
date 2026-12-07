import "server-only";

import { env } from "@/env";
import { DATA_EXPORT_LINK_TTL_SECONDS, DEFAULT_SIGNED_IN_PATH } from "@/lib/constants";
import {
  AccountDeletedEmail,
  ACCOUNT_DELETED_SUBJECT,
} from "@/server/integrations/email/templates/account-deleted";
import {
  DataExportEmail,
  DATA_EXPORT_SUBJECT,
} from "@/server/integrations/email/templates/data-export";
import { WelcomeEmail, WELCOME_SUBJECT } from "@/server/integrations/email/templates/welcome";
import { sendEmail } from "@/server/integrations/email/email.service";
import { createDownloadUrl } from "@/server/integrations/storage";

import { findProfile } from "./users.repository";

const SECONDS_PER_HOUR = 3600;

export async function sendDataExportEmail(userId: string, key: string): Promise<void> {
  const profile = await findProfile(userId);
  if (!profile) return;

  const downloadUrl = await createDownloadUrl({
    key,
    filename: "proofvault-export.zip",
    inline: false,
    expiresInSeconds: DATA_EXPORT_LINK_TTL_SECONDS,
  });

  await sendEmail({
    to: profile.email,
    subject: DATA_EXPORT_SUBJECT,
    template: DataExportEmail({
      name: profile.name,
      downloadUrl,
      expiresInHours: DATA_EXPORT_LINK_TTL_SECONDS / SECONDS_PER_HOUR,
    }),
  });
}

export async function sendAccountDeletedEmail(email: string, name: string | null): Promise<void> {
  await sendEmail({
    to: email,
    subject: ACCOUNT_DELETED_SUBJECT,
    template: AccountDeletedEmail({ name }),
  });
}

export async function sendWelcomeEmail(userId: string): Promise<void> {
  const profile = await findProfile(userId);
  if (!profile) return;

  await sendEmail({
    to: profile.email,
    subject: WELCOME_SUBJECT,
    template: WelcomeEmail({
      name: profile.name,
      vaultUrl: `${env.APP_URL}${DEFAULT_SIGNED_IN_PATH}`,
      settingsUrl: `${env.APP_URL}/settings`,
    }),
  });
}
