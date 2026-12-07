import "server-only";

import { eventType } from "inngest";
import { z } from "zod";

export const documentUploadedSchema = z.object({
  documentId: z.string().min(1),
  userId: z.string().min(1),
});

export const documentUploaded = eventType("document/uploaded", {
  schema: documentUploadedSchema,
});

export const reminderDueSchema = z.object({
  reminderId: z.string().min(1),
});

export const reminderDue = eventType("reminder/due", {
  schema: reminderDueSchema,
});

export const claimRequestedSchema = z.object({
  claimId: z.string().min(1),
  userId: z.string().min(1),
});

export const claimRequested = eventType("claim/requested", {
  schema: claimRequestedSchema,
});

export const claimDecisionSchema = z.object({
  claimId: z.string().min(1),
  userId: z.string().min(1),
  decision: z.enum(["approve", "reject", "clarify", "edit"]),
  editedBody: z.string().optional(),
  answer: z.string().optional(),
});

export const claimDecision = eventType("claim/decision", {
  schema: claimDecisionSchema,
});

export const claimApprovedSchema = z.object({
  claimId: z.string().min(1),
  userId: z.string().min(1),
});

export const claimApproved = eventType("claim/approved", {
  schema: claimApprovedSchema,
});

export const comparisonRequestedSchema = z.object({
  caseId: z.string().min(1),
  userId: z.string().min(1),
  comparisonIds: z.array(z.string().min(1)).min(1),
});

export const comparisonRequested = eventType("comparison/requested", {
  schema: comparisonRequestedSchema,
});

export const emailReceivedSchema = z.object({
  inboundEmailId: z.string().min(1),
  userId: z.string().min(1),
});

export const emailReceived = eventType("email/received", {
  schema: emailReceivedSchema,
});

export const userExportRequestedSchema = z.object({
  userId: z.string().min(1),
  exportId: z.string().min(1),
});

export const userExportRequested = eventType("user/export-requested", {
  schema: userExportRequestedSchema,
});

export const userDeletionRequestedSchema = z.object({
  userId: z.string().min(1),
  requestedAt: z.string().min(1),
});

export const userDeletionRequested = eventType("user/deletion-requested", {
  schema: userDeletionRequestedSchema,
});

export const evidenceVerifyRequestedSchema = z.object({
  userId: z.string().min(1),
});

export const evidenceVerifyRequested = eventType("evidence/verify-requested", {
  schema: evidenceVerifyRequestedSchema,
});

export const userCreatedSchema = z.object({
  userId: z.string().min(1),
});

export const userCreated = eventType("user/created", {
  schema: userCreatedSchema,
});
