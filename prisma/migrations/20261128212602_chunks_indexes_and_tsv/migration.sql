-- Keyword search column: Postgres keeps it in sync with "content" automatically.
-- Prisma created "content_tsv" as a plain column, so replace it with a generated one.
ALTER TABLE "chunks" DROP COLUMN "content_tsv";
ALTER TABLE "chunks"
  ADD COLUMN "content_tsv" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', "content")) STORED;

-- Keyword search index (full-text search with websearch_to_tsquery).
CREATE INDEX "chunks_content_tsv_idx" ON "chunks" USING GIN ("content_tsv");

-- Vector search index: approximate nearest neighbours by cosine distance.
CREATE INDEX "chunks_embedding_hnsw_idx" ON "chunks" USING hnsw ("embedding" vector_cosine_ops);
