import "server-only";

import { eventType } from "inngest";
import { z } from "zod";

export const documentUploaded = eventType("document/uploaded", {
  schema: z.object({
    documentId: z.string().min(1),
    userId: z.string().min(1),
  }),
});
