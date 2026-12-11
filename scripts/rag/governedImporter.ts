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
import type { ChunkMetadata } from '../../lib/knowledge';
import { stableHashId } from '../../lib/stableId';
import { Database } from '../../src/infrastructure/database';
import type { PortalType } from '../../src/types/canonical';
import { isDomainNodeId, type DomainNodeId } from '../../src/domain/industrialist/graph';
import { isMechatronicsTier, type MechatronicsTier } from '../../src/knowledge/taxonomies/mechatronics';

export interface ImportedDocument {
  document: string;
  size_bytes: number;
  source_status: 'USER_PRIVATE';
  provenance: 'user_imported';
  /**
   * Optional mechatronics tier / domain-node tags (Sprint D). Validated
   * against the shared unions and stamped into every chunk's metadata
   * (JSONB-only). Absent keys are omitted, so pre-D plans are unchanged.
   */
  tier?: MechatronicsTier;
  domainNode?: DomainNodeId;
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

export interface ReplaceResult {
  documents: Array<{ document: string; chunk_count: number; stale_deleted: number }>;
  total_chunks: number;
  stale_deleted: number;
  errors: [];
}

/** Deterministic document id: same source directory + file name → same id. */
function documentIdFor(plan: ImportPlan, doc: ImportedDocument): string {
  return stableHashId(`${plan.source_dir}|${doc.document}`);
}

/** Map plan chunks to the governed `storeChunks` input. Shared by both entry
 *  points so replacement writes exactly what a plain import would write.
 *  Metadata is the shared `ChunkMetadata`: the industrial `domainNode`
 *  accepted here is the one `DomainNodeId`, threaded from the plan when a
 *  caller provides it (Sprint D threads the selector; until then it is
 *  simply absent). */
function buildChunks(plan: ImportPlan, doc: ImportedDocument, documentId: string) {
  return doc.chunks.map((chunk) => {
    const metadata: ChunkMetadata = {
      chunkIndex: chunk.index,
      sizeChars: chunk.size_chars,
      sourceDocument: doc.document,
      sourceDir: plan.source_dir,
      sourceId: chunk.id,
      generatedAt: plan.generated_at,
      sourceStatus: doc.source_status,
      provenance: doc.provenance,
    };
    // Sprint D: optional tier / domain-node tags, validated before writing.
    // Absent keys stay absent — pre-D plans are byte-identical.
    if (doc.tier !== undefined) metadata.tier = doc.tier;
    if (doc.domainNode !== undefined) metadata.domainNode = doc.domainNode;
    return {
      id: stableHashId(`${documentId}|${chunk.id}`),
      content: chunk.content,
      metadata,
    };
  });
}

function assertPlanWritable(plan: ImportPlan): void {
  if (!plan.license_confirmed) {
    throw new Error('[GOVERNANCE ERROR] Import plan is not license-confirmed; refusing to write.');
  }
  if (plan.default_source_status !== 'USER_PRIVATE') {
    throw new Error('[GOVERNANCE ERROR] Import plan default source_status is not USER_PRIVATE; refusing to write.');
  }
}

/**
 * Fail closed on unknown tier / domain-node keys. Plans are JSON, so the
 * shared TS unions alone cannot reject a bad key — an unvalidated tag
 * would silently fork the taxonomy the retrieval weighting reads.
 */
function assertDocumentMetadata(doc: ImportedDocument): void {
  if (doc.tier !== undefined && !isMechatronicsTier(doc.tier)) {
    throw new Error(`[GOVERNANCE ERROR] Document "${doc.document}" has unknown mechatronics tier: ${String(doc.tier)}.`);
  }
  if (doc.domainNode !== undefined && !isDomainNodeId(doc.domainNode)) {
    throw new Error(`[GOVERNANCE ERROR] Document "${doc.document}" has unknown industrial domain node: ${String(doc.domainNode)}.`);
  }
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
  assertPlanWritable(plan);
  for (const doc of plan.documents) assertDocumentMetadata(doc);

  const errors: Array<{ document: string; error: string }> = [];
  let totalChunks = 0;

  for (const doc of plan.documents) {
    const documentId = documentIdFor(plan, doc);
    const chunks = buildChunks(plan, doc, documentId);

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

/**
 * Replace a document's chunks instead of only upserting them.
 *
 * Order is deliberate and fail-closed:
 *   1. write every new chunk (through `storeChunks`);
 *   2. only if every write succeeded, read the document's existing chunk ids;
 *   3. delete the ids that are not in the new set, in batches of at most 100.
 *
 * If a new write fails, no stale delete is attempted and the pre-existing
 * chunks are preserved. If a stale delete fails, the new chunks stay, the
 * undeleted stale chunks stay, and this function throws. It is NOT atomic:
 * old and new chunks may briefly coexist, and a concurrent replacement is not
 * coordinated (see ADR-013).
 *
 * Empty documents are rejected before any write: a replacement must never
 * silently erase a learner's notes.
 */
export async function replaceDocumentPlan(
  plan: ImportPlan,
  portalType: PortalType,
  userId: string,
): Promise<ReplaceResult> {
  assertPlanWritable(plan);
  for (const doc of plan.documents) assertDocumentMetadata(doc);

  if (plan.documents.length === 0) {
    throw new Error('[GOVERNANCE ERROR] Replacement plan has no documents; refusing to run.');
  }
  for (const doc of plan.documents) {
    if (doc.chunks.length === 0) {
      throw new Error(
        `[GOVERNANCE ERROR] Replacement for "${doc.document}" has no chunks; refusing to erase existing content.`,
      );
    }
  }

  const documents: ReplaceResult['documents'] = [];
  let totalChunks = 0;
  let totalDeleted = 0;

  for (const doc of plan.documents) {
    const documentId = documentIdFor(plan, doc);
    const chunks = buildChunks(plan, doc, documentId);

    let write;
    try {
      write = await storeChunks({
        userId,
        portalType,
        documentId,
        title: doc.document,
        chunks,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(
        `[GOVERNANCE ERROR] Replacement for "${doc.document}" failed before stale cleanup: ${message}`,
        { cause: err },
      );
    }

    if (write.failed > 0 || write.stored !== write.total) {
      throw new Error(
        `[GOVERNANCE ERROR] Replacement for "${doc.document}" wrote ${write.stored}/${write.total} chunk(s); refusing to delete stale chunks.`,
      );
    }

    const existing = (await Database.governedQuery({
      table: 'document_chunks',
      columns: 'id',
      portalType,
      userId,
    }).eq('document_id', documentId)) as unknown as {
      data: Array<{ id: string }> | null;
      error: { message: string } | null;
    };

    if (existing.error) {
      throw new Error(
        `[GOVERNANCE ERROR] Could not read existing chunk ids for "${doc.document}": ${existing.error.message}`,
      );
    }

    const newIds = new Set(chunks.map((chunk) => chunk.id));
    const staleIds = (existing.data ?? [])
      .map((row) => row.id)
      .filter((id) => !newIds.has(id));

    const deleted = await Database.governedDeleteDocumentChunks({
      userId,
      portalType,
      documentId,
      ids: staleIds,
    });

    totalChunks += write.stored;
    totalDeleted += deleted;
    documents.push({ document: doc.document, chunk_count: write.stored, stale_deleted: deleted });
  }

  return {
    documents,
    total_chunks: totalChunks,
    stale_deleted: totalDeleted,
    errors: [],
  };
}
