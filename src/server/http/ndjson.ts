import "server-only";

import { toErrorPayload } from "./route-handler";

const encoder = new TextEncoder();

function encodeLine(payload: unknown): Uint8Array {
  return encoder.encode(`${JSON.stringify(payload)}\n`);
}

export function createNdjsonResponse(
  events: AsyncGenerator<unknown>,
  headers: Record<string, string> = {},
): Response {
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await events.next();
        if (done) {
          controller.close();
          return;
        }
        controller.enqueue(encodeLine(value));
      } catch (error) {
        controller.enqueue(encodeLine({ type: "error", error: toErrorPayload(error).error }));
        controller.close();
      }
    },
    async cancel() {
      await events.return(undefined);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Accel-Buffering": "no",
      ...headers,
    },
  });
}
