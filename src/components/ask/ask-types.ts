import type { AskScopeType } from "@/generated/prisma/enums";

export type AskCitation = {
  marker: string;
  chunkId: string;
  documentId: string;
  pageNumber: number | null;
  preview: string;
};

export type AskGroundingValue = "GROUNDED" | "PARTIAL" | "NOT_FOUND";

export type AskMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  citations: AskCitation[] | null;
  grounding: AskGroundingValue | null;
  createdAt: string;
};

export type AskSessionSummary = {
  id: string;
  title: string;
  scopeType: AskScopeType;
  scopeId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AskSessionDetail = AskSessionSummary & { messages: AskMessage[] };

export type AskSessionList = { sessions: AskSessionSummary[]; nextCursor: string | null };

export type AskStreamEventPayload =
  | { type: "status"; message: string }
  | { type: "token"; text: string }
  | { type: "citations"; citations: AskCitation[] }
  | { type: "grounding"; grounding: AskGroundingValue }
  | {
      type: "done";
      sessionId: string;
      messageId: string;
      answer: string;
      citations: AskCitation[];
      grounding: AskGroundingValue;
    }
  | { type: "error"; error: { code: string; message: string; correlationId?: string } };
