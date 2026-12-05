import { askRequestSchema } from "@/lib/validators/ask.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { createNdjsonResponse } from "@/server/http/ndjson";
import { startAnswer } from "@/server/modules/ask/ask.service";

export const maxDuration = 60;

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const { question, scope, sessionId } = await parseJsonBody(request, askRequestSchema);

  const run = await startAnswer({ userId: user.id, question, scope, sessionId });

  return createNdjsonResponse(run.events(), { "X-Session-Id": run.sessionId });
});
