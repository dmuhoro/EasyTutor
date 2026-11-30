/**
 * Governed RAG document importer (Layer B).
 *
 * Writes an import plan produced by scripts/rag/import-documents.mjs through
 * the governed database boundary (`Database.governedWrite`). Every imported
 * document and chunk is stamped `source_status: 'USER_PRIVATE'` and written
 * through `documents` / `document_chunks`, both of which are owner-column
 * governed and portal-scoped tables.
 *
 * No import happens without an authenticated user and a resolved portal.
 * No third-party, copyrighted or official material may be imported without
 * a written licence/rights basis and a named human reviewer.
 */
import { Database } from '../../src/infrastructure/database';
import type { GovernedPayload } from '../../src/infrastructure/database/taxonomyGuards';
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
 * Writes an import plan through the governed database boundary. Each document
 * row is inserted into `documents`; each chunk row into `document_chunks`.
 * Both tables are owner-column governed (`user_id`) and portal-scoped.
 *
 * Returns a result summary; throws on the first failure so no partial import
 * is silently accepted.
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
    const docPayload: GovernedPayload = {
      title: doc.document,
      source_status: 'USER_PRIVATE',
      provenance: 'user_imported',
      size_bytes: doc.size_bytes,
      source_dir: plan.source_dir,
      generated_at: plan.generated_at,
      portal_type: portalType,
    };

    try {
      await Database.governedWrite('documents', docPayload, {
        portalType,
        userId,
        matchFields: { title: doc.document, user_id: userId },
      });
    } catch (err: unknown) {
      errors.push({
        document: doc.document,
        error: err instanceof Error ? err.message : String(err),
      });
      continue;
    }

    for (const chunk of doc.chunks) {
      const chunkPayload: GovernedPayload = {
        chunk_id: chunk.id,
        content: chunk.content,
        chunk_index: chunk.index,
        size_chars: chunk.size_chars,
        source_document: doc.document,
        source_status: 'USER_PRIVATE',
        provenance: 'user_imported',
        portal_type: portalType,
      };

      try {
        await Database.governedWrite('document_chunks', chunkPayload, {
          portalType,
          userId,
          matchFields: { chunk_id: chunk.id, user_id: userId },
        });
        totalChunks += 1;
      } catch (err: unknown) {
        errors.push({
          document: doc.document,
          error: `chunk ${chunk.index}: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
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
