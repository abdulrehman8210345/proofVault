import "server-only";

import { runChainVerification } from "@/server/modules/evidence/evidence.verify.service";

import { inngest } from "../client";
import { evidenceVerifyRequested } from "../events";

export const verifyEvidenceChain = inngest.createFunction(
  {
    id: "verify-evidence-chain",
    triggers: [evidenceVerifyRequested],
    concurrency: { limit: 1, key: "event.data.userId" },
    retries: 2,
  },
  async ({ event, step }) => {
    const result = await step.run("verify-and-record", () => runChainVerification(event.data.userId));
    return { ok: result.ok, eventsChecked: result.eventsChecked };
  },
);
