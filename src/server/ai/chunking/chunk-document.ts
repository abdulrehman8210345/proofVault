import "server-only";

import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

import { DocumentKind } from "@/generated/prisma/enums";

import { PAGE_BREAK } from "../guardrails/sanitize-document-text";
import { buildChunkHeader } from "./chunk-header";

const DEFAULT_CHUNK_SIZE = 900;
const WARRANTY_CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 150;
const CHARACTERS_PER_TOKEN = 4;

export type DocumentToChunk = {
  kind: DocumentKind;
  filename: string;
  pageCount: number | null;
  extractedText: string;
  extraction: unknown;
};

export type TextChunk = {
  chunkIndex: number;
  pageNumber: number | null;
  content: string;
  tokenCount: number;
};

function chunkSizeFor(kind: DocumentKind): number {
  return kind === DocumentKind.WARRANTY_CARD ? WARRANTY_CHUNK_SIZE : DEFAULT_CHUNK_SIZE;
}

function pageNumberFor(pageIndex: number, pageTexts: string[], pageCount: number | null) {
  if (pageTexts.length > 1) return pageIndex + 1;
  return pageCount === 1 ? 1 : null;
}

export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / CHARACTERS_PER_TOKEN);
}

export async function chunkDocument(document: DocumentToChunk): Promise<TextChunk[]> {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: chunkSizeFor(document.kind),
    chunkOverlap: CHUNK_OVERLAP,
  });
  const header = buildChunkHeader(document);
  const pageTexts = document.extractedText.split(PAGE_BREAK);

  const chunks: TextChunk[] = [];

  for (const [pageIndex, pageText] of pageTexts.entries()) {
    if (pageText.trim() === "") continue;

    const pageNumber = pageNumberFor(pageIndex, pageTexts, document.pageCount);

    for (const piece of await splitter.splitText(pageText)) {
      const content = `${header}\n${piece.trim()}`;
      chunks.push({
        chunkIndex: chunks.length,
        pageNumber,
        content,
        tokenCount: estimateTokenCount(content),
      });
    }
  }

  return chunks;
}
