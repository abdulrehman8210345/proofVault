import "server-only";

import { interrupt } from "@langchain/langgraph";

import type { ApprovalDecision, ClaimStateType, ClaimStateUpdate } from "../claim.state";

export type ApprovalWarning = { statement: string; problem: string };

export type ApprovalRequest = {
  subject: string;
  body: string;
  warnings: ApprovalWarning[];
  isLowConfidence: boolean;
};

export type ApprovalResponse = {
  decision: ApprovalDecision;
  editedBody?: string;
};

export function humanApproval(state: ClaimStateType): ClaimStateUpdate {
  if (!state.draft) throw new Error("human-approval ran before draft-letter");

  const response = interrupt<ApprovalRequest, ApprovalResponse>({
    subject: state.draft.subject,
    body: state.draft.body,
    warnings: state.critique?.verdict === "FAIL" ? state.critique.issues : [],
    isLowConfidence: state.draft.isLowConfidence,
  });

  if (response.decision !== "edit") return { decision: response.decision };

  const editedBody = response.editedBody?.trim();
  if (!editedBody) throw new Error("An edit needs the new letter text");

  return {
    decision: "edit",
    draft: { ...state.draft, body: editedBody, isUserEdited: true },
  };
}
