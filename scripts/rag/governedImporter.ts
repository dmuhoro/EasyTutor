/**
 * Governed RAG document importer (Layer B).
 *
 * Writes an import plan produced by scripts/rag/import-documents.mjs through
 * the shipped `storeChunks` ingestion path (`lib/knowledge.ts`), which itself
 * uses the governed database boundary (`Database.governedWrite`).
 *
 * The committed schema for `documents` and `document_chunks` has UUID primary
 * keys and no `source_status` / `provenance` / `chunk_id` / `chunk_index`
 * columns. This importer therefore derives UUID ids and puts import metadata
 * in the JSONB `metadata` column instead of inventing schema columns.
 *
 * Every imported chunk is stamped USER_PRIVATE by `storeChunks`; no import
 * happens without an authenticated user and a resolved portal. No third-party,
 * copyrighted or official material may be imported without a written
 * licence/rights basis and a named human reviewer.
 */
import { storeChunks } from '../../lib/knowledge';
import { stableHashId } from '../../lib/stableId';
import type { PortalType } from '../../src/types/canonical';

export interface ImportedDocument {
  document: string;
  size_bytes: number;
  source_status: 'USER_PRIVATE';
  provenance: 'user_imported';
  chunks: Array<{
    id: string;
    content: string;
    index: number;
    size_chars: number;
  }>;
}

export interface ImportPlan {
  generated_at: string;
  source_dir: string;
  license_confirmed: boolean;
  total_documents: number;
  total_chunks: number;
  default_source_status: 'USER_PRIVATE';
  provenance: 'user_imported';
  governed_write_target: ['documents', 'document_chunks'];
  documents: ImportedDocument[];
}

export interface ImportResult {
  documents: Array<{ document: string; chunk_count: number }>;
  total_chunks: number;
  errors: Array<{ document: string; error: string }>;
}

/**
 * Writes an import plan through the real ingestion path. Each document gets a
 * deterministic UUID derived from its source directory and filename; each
 * chunk gets a deterministic UUID derived from the document id and the
 * plan's chunk id. Re-importing the same plan therefore upserts, never
 * duplicates.
 *
 * Returns a result summary; throws after collecting explicit errors so no
 * failed or dropped chunk is silently accepted.
 */
export async function importDocumentPlan(
  plan: ImportPlan,
  portalType: PortalType,
  userId: string,
): Promise<ImportResult> {
  if (!plan.license_confirmed) {
    throw new Error('[GOVERNANCE ERROR] Import plan is not license-confirmed; refusing to write.');
  }
  if (plan.default_source_status !== 'USER_PRIVATE') {
    throw new Error('[GOVERNANCE ERROR] Import plan default source_status is not USER_PRIVATE; refusing to write.');
  }

  const errors: Array<{ document: string; error: string }> = [];
  let totalChunks = 0;

  for (const doc of plan.documents) {
    const documentId = stableHashId(`${plan.source_dir}|${doc.document}`);
    const chunks = doc.chunks.map((chunk) => ({
      id: stableHashId(`${documentId}|${chunk.id}`),
      content: chunk.content,
      metadata: {
        chunkIndex: chunk.index,
        sizeChars: chunk.size_chars,
        sourceDocument: doc.document,
        sourceDir: plan.source_dir,
        sourceId: chunk.id,
        generatedAt: plan.generated_at,
        sourceStatus: doc.source_status,
        provenance: doc.provenance,
      },
    }));

    try {
      const result = await storeChunks({
        userId,
        portalType,
        documentId,
        title: doc.document,
        chunks,
      });
      totalChunks += result.stored;
      if (result.failed > 0 || result.stored !== result.total) {
        errors.push({
          document: doc.document,
          error: `${result.failed} of ${result.total} chunk write(s) failed`,
        });
      }
    } catch (err: unknown) {
      errors.push({
        document: doc.document,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `[GOVERNANCE ERROR] Import completed with ${errors.length} failure(s): ${errors
        .map((e) => `${e.document}: ${e.error}`)
        .join('; ')}`,
    );
  }

  return {
    documents: plan.documents.map((d) => ({ document: d.document, chunk_count: d.chunks.length })),
    total_chunks: totalChunks,
    errors: [],
  };
}
