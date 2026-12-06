import "server-only";

import type { AiRunSubject } from "@/server/ai/ai-runs";
import { EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";

import type { ClaimStateType } from "./claim.state";

export function claimRunSubject(state: Pick<ClaimStateType, "userId" | "claimId">): AiRunSubject {
  return { userId: state.userId, subjectType: EVIDENCE_SUBJECT.CLAIM, subjectId: state.claimId };
}
