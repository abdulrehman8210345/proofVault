import { Annotation } from "@langchain/langgraph";

import type { PhotoFinding } from "@/server/ai/schemas/photo-findings.schema";

import { lastValue } from "../state-helpers";

export type ComparisonPlan = {
  comparisonId: string;
  roomId: string;
  roomName: string;
  moveInDocumentId: string;
  moveOutDocumentId: string;
};

export type RoomResult = {
  comparisonId: string;
  roomId: string;
  roomName: string;
  summary: string;
  findings: PhotoFinding[];
  modelName: string | null;
  failureReason: string | null;
};

export const ComparisonState = Annotation.Root({
  userId: Annotation<string>(),
  caseId: Annotation<string>(),
  comparisonIds: Annotation<string[]>(),
  plans: lastValue<ComparisonPlan[]>(() => []),
  roomResults: Annotation<RoomResult[]>({
    reducer: (current, update) => [...current, ...update],
    default: () => [],
  }),
  verified: lastValue<RoomResult[]>(() => []),
});

export const CompareRoomInput = Annotation.Root({
  userId: Annotation<string>(),
  plan: Annotation<ComparisonPlan>(),
});

export type ComparisonStateType = typeof ComparisonState.State;
export type ComparisonStateUpdate = typeof ComparisonState.Update;
export type CompareRoomInputType = typeof CompareRoomInput.State;
