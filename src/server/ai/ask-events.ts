import type { AskGrounding } from "@/generated/prisma/enums";

import type { AnswerCitation } from "./citations";

export type AskStreamEvent =
  | { type: "status"; message: string }
  | { type: "token"; text: string }
  | { type: "citations"; citations: AnswerCitation[] }
  | { type: "grounding"; grounding: AskGrounding }
  | {
      type: "done";
      answer: string;
      citations: AnswerCitation[];
      grounding: AskGrounding;
      aiRunId: string | null;
    };
