import "server-only";

import type { ClaimStateType, ClaimStateUpdate } from "../claim.state";

export function finalizeClaim(state: ClaimStateType): ClaimStateUpdate {
  if (!state.draft) throw new Error("finalize ran before draft-letter");

  return { finalBody: state.draft.body };
}
