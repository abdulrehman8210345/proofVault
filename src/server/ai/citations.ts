import type { SearchHit } from "@/server/modules/search/search.service";

const MARKER_PATTERN = /[\[【]\s*(S\d+)\s*[\]】]/g;
const PREVIEW_CHARACTERS = 160;

export type CitationSource = {
  marker: string;
  hit: SearchHit;
};

export type AnswerCitation = {
  marker: string;
  chunkId: string;
  documentId: string;
  pageNumber: number | null;
  preview: string;
};

function buildPreview(content: string): string {
  const [, ...body] = content.split("\n");
  const text = (body.length > 0 ? body.join(" ") : content).replace(/\s+/g, " ").trim();
  return text.slice(0, PREVIEW_CHARACTERS);
}

export function assignMarkers(hits: SearchHit[]): CitationSource[] {
  return hits.map((hit, index) => ({ marker: `S${index + 1}`, hit }));
}

export function resolveCitations(
  answer: string,
  sources: CitationSource[],
): { answer: string; citations: AnswerCitation[] } {
  const sourceByMarker = new Map(sources.map((source) => [source.marker, source]));
  const citations = new Map<string, AnswerCitation>();

  const cleanedAnswer = answer.replace(MARKER_PATTERN, (_match, marker: string) => {
    const source = sourceByMarker.get(marker);
    if (!source) return "";

    if (!citations.has(marker)) {
      citations.set(marker, {
        marker,
        chunkId: source.hit.id,
        documentId: source.hit.documentId,
        pageNumber: source.hit.pageNumber,
        preview: buildPreview(source.hit.content),
      });
    }

    return `[${marker}]`;
  });

  return { answer: cleanedAnswer.replace(/[ \t]{2,}/g, " ").trim(), citations: [...citations.values()] };
}
