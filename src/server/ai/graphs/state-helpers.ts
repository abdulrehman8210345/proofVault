import { Annotation } from "@langchain/langgraph";

export function lastValue<T>(defaultValue: () => T) {
  return Annotation<T>({ reducer: (_current, update) => update, default: defaultValue });
}
