import type { AskCitation } from "./ask-types";
import { CitationChip } from "./citation-chip";

const MARKER_SPLIT = /(\[S\d+\])/g;

export function MessageContent({ text, citations }: { text: string; citations: AskCitation[] }) {
  const byMarker = new Map(citations.map((citation) => [citation.marker, citation]));

  return (
    <p className="leading-relaxed break-words whitespace-pre-wrap">
      {text.split(MARKER_SPLIT).map((part, index) => {
        const marker = /^\[(S\d+)\]$/.exec(part)?.[1];
        if (!marker) return part;

        const citation = byMarker.get(marker);
        return citation ? (
          <CitationChip key={index} citation={citation} />
        ) : (
          <span key={index} className="font-mono text-[10px] text-muted-foreground">
            {part}
          </span>
        );
      })}
    </p>
  );
}
