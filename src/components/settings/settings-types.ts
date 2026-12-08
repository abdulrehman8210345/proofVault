import type { AiRunKind } from "@/generated/prisma/enums";

export type SettingsProfile = {
  name: string | null;
  email: string;
  image: string | null;
  timezone: string;
  emailRemindersEnabled: boolean;
  inboxAddress: string | null;
  deletionScheduledFor: string | null;
};

export type AiUsageSummary = {
  days: number;
  calls: number;
  errors: number;
  errorRate: number;
  fallbackRate: number;
  avgLatencyMs: number | null;
  inputTokens: number;
  outputTokens: number;
  byKind: { kind: AiRunKind; calls: number; errors: number; avgLatencyMs: number | null }[];
  byDay: { day: string; calls: number; errors: number }[];
};

