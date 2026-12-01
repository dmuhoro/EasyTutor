import { describe, expect, it, beforeEach } from 'vitest';
import { mockSupabase, TEST_USER_ID } from '../utils/mockSupabase';
import { importDocumentPlan, replaceDocumentPlan } from '../../scripts/rag/governedImporter';
import type { ImportPlan } from '../../scripts/rag/governedImporter';
import { Database } from '../../src/infrastructure/database';
import { sha256 } from '../../src/rag/documentProcessor';
import { stableHashId } from '../../lib/stableId';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';

const DOCUMENT_COLUMNS = new Set(['id', 'user_id', 'title', 'portal_type', 'updated_at', 'created_at']);
const CHUNK_COLUMNS = new Set([
  'id',
  'document_id',
  'user_id',
  'content',
  'embedding',
  'metadata',
  'portal_type',
  'taxonomy_scope',
  'curriculum_scope',
  'school_scope',
  'vector_namespace',
  'created_at',
  'content_tsv',
]);

function expectOnlyColumns(row: Record<string, unknown>, allowed: Set<string>) {
  for (const key of Object.keys(row)) {
    expect(allowed.has(key)).toBe(true);
  }
}

/** A chunk id is position + content derived, exactly like the real processor:
 *  repeated identical paragraphs still get distinct ids because the index is
 *  part of the seed. */
function chunkId(index: number, content: string): string {
  return `chunk-${index}-${sha256(`${index}:${content}`).slice(0, 12)}`;
}

function makePlan(
  contents: string[],
  overrides: Partial<ImportPlan> = {},
  document = 'sample.txt',
): ImportPlan {
  const chunks = contents.map((content, index) => ({
    id: chunkId(index, content),
    content,
    index,
    size_chars: content.length,
  }));

  return {
    generated_at: '2026-12-01T00:00:00.000Z',
    source_dir: 'docs/rag-sources',
    license_confirmed: true,
    total_documents: 1,
    total_chunks: chunks.length,
    default_source_status: 'USER_PRIVATE',
    provenance: 'user_imported',
    governed_write_target: ['documents', 'document_chunks'],
    documents: [
      {
        document,
        size_bytes: 42,
        source_status: 'USER_PRIVATE',
        provenance: 'user_imported',
        chunks,
      },
    ],
    ...overrides,
  };
}

describe('replacement semantics (ADR-013)', () => {
  beforeEach(() => {
    mockSupabase.reset();
  });

  it('leaves the default import path as upsert-only (replacement is opt-in)', async () => {
    await importDocumentPlan(makePlan(['alpha', 'beta', 'gamma']), 'knowledge_explorer', TEST_USER_ID);
    await importDocumentPlan(makePlan(['delta']), 'knowledge_explorer', TEST_USER_ID);

    // The shipped path must NOT start deleting: paste/library callers rely on
    // upsert-only behaviour.
    expect(mockSupabase.db.document_chunks).toHaveLength(4);
    expect(mockSupabase.deletes).toHaveLength(0);
  });

  it('replays the same plan with no duplicates and no deletes', async () => {
    const plan = makePlan(['alpha', 'beta']);

    await replaceDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);
    const second = await replaceDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    expect(mockSupabase.db.documents).toHaveLength(1);
    expect(mockSupabase.db.document_chunks).toHaveLength(2);
    expect(second.stale_deleted).toBe(0);
    expect(mockSupabase.deletes).toHaveLength(0);
  });

  it('removes stale chunks when the source shrinks', async () => {
    const first = await replaceDocumentPlan(
      makePlan(['alpha one', 'alpha two', 'alpha three']),
      'knowledge_explorer',
      TEST_USER_ID,
    );
    expect(first.documents[0].chunk_count).toBe(3);

    const second = await replaceDocumentPlan(
      makePlan(['beta one']),
      'knowledge_explorer',
      TEST_USER_ID,
    );

    expect(second.documents[0].stale_deleted).toBe(3);
    expect(second.stale_deleted).toBe(3);
    expect(mockSupabase.db.document_chunks.map((row) => row.content)).toEqual(['beta one']);
  });

  it('removes every stale chunk when the content changes but the length does not', async () => {
    await replaceDocumentPlan(makePlan(['old one', 'old two']), 'knowledge_explorer', TEST_USER_ID);
    const result = await replaceDocumentPlan(
      makePlan(['new one', 'new two']),
      'knowledge_explorer',
      TEST_USER_ID,
    );

    expect(result.documents[0].stale_deleted).toBe(2);
    expect(mockSupabase.db.document_chunks.map((row) => row.content).sort()).toEqual([
      'new one',
      'new two',
    ]);
  });

  it('preserves old chunks and deletes nothing when a new write fails, then converges on retry', async () => {
    await replaceDocumentPlan(makePlan(['old one', 'old two']), 'knowledge_explorer', TEST_USER_ID);
    const deletesBefore = mockSupabase.deletes.length;

    // Fail the second new chunk write: the first new chunk is written, the
    // replacement must abort before any stale cleanup.
    mockSupabase.failNext('document_chunks', 'upsert', 'simulated write failure');
    await expect(
      replaceDocumentPlan(makePlan(['new one', 'new two']), 'knowledge_explorer', TEST_USER_ID),
    ).rejects.toThrow(/refusing to delete stale chunks/);

    expect(mockSupabase.deletes.length).toBe(deletesBefore);
    const afterFailure = mockSupabase.db.document_chunks.map((row) => row.content);
    expect(afterFailure).toContain('old one');
    expect(afterFailure).toContain('old two');

    // A retry re-writes the deterministic ids and removes the old ones.
    const retry = await replaceDocumentPlan(
      makePlan(['new one', 'new two']),
      'knowledge_explorer',
      TEST_USER_ID,
    );
    expect(retry.stale_deleted).toBe(2);
    expect(mockSupabase.db.document_chunks.map((row) => row.content).sort()).toEqual([
      'new one',
      'new two',
    ]);
  });

  it('keeps new chunks and reports failure when a stale delete fails', async () => {
    await replaceDocumentPlan(makePlan(['old one', 'old two']), 'knowledge_explorer', TEST_USER_ID);
    mockSupabase.failNext('document_chunks', 'delete', 'simulated delete failure');

    await expect(
      replaceDocumentPlan(makePlan(['new one']), 'knowledge_explorer', TEST_USER_ID),
    ).rejects.toThrow(/DB DELETE FAILURE/);

    const contents = mockSupabase.db.document_chunks.map((row) => row.content).sort();
    expect(contents).toEqual(['new one', 'old one', 'old two']);
  });

  it('deletes stale ids in batches of at most 100 and reports partial-batch failure', async () => {
    const many = Array.from({ length: 120 }, (_, index) => `old paragraph ${index}`);
    await replaceDocumentPlan(makePlan(many), 'knowledge_explorer', TEST_USER_ID);

    // First delete batch (100 ids) succeeds, the second (20 ids) fails.
    mockSupabase.failDeleteAfter('document_chunks', 1, 'simulated second-batch failure');
    await expect(
      replaceDocumentPlan(makePlan(['fresh paragraph']), 'knowledge_explorer', TEST_USER_ID),
    ).rejects.toThrow(/DB DELETE FAILURE/);

    // 100 stale rows are gone, 20 stale rows plus the new chunk remain.
    expect(mockSupabase.db.document_chunks).toHaveLength(21);
    expect(mockSupabase.db.document_chunks.map((row) => row.content)).toContain('fresh paragraph');
    expect(mockSupabase.deletes).toHaveLength(1);
    const inFilter = mockSupabase.deletes[0].filters.find((filter) => filter.op === 'in');
    expect(inFilter?.value).toHaveLength(100);

    // A retry converges to the new set only.
    const retry = await replaceDocumentPlan(
      makePlan(['fresh paragraph']),
      'knowledge_explorer',
      TEST_USER_ID,
    );
    expect(retry.stale_deleted).toBe(20);
    expect(mockSupabase.db.document_chunks.map((row) => row.content)).toEqual(['fresh paragraph']);
  });

  it('sends stale deletes in batches of at most 100 ids', async () => {
    const many = Array.from({ length: 120 }, (_, index) => `old paragraph ${index}`);
    await replaceDocumentPlan(makePlan(many), 'knowledge_explorer', TEST_USER_ID);

    await replaceDocumentPlan(makePlan(['fresh paragraph']), 'knowledge_explorer', TEST_USER_ID);

    const batchSizes = mockSupabase.deletes.map((entry) => {
      const inFilter = entry.filters.find((filter) => filter.op === 'in');
      return (inFilter?.value as unknown[]).length;
    });
    expect(batchSizes).toEqual([100, 20]);
    expect(Math.max(...batchSizes)).toBeLessThanOrEqual(100);
  });

  it('rejects an empty replacement before writing or deleting anything', async () => {
    await replaceDocumentPlan(makePlan(['keep me']), 'knowledge_explorer', TEST_USER_ID);
    const chunkCount = mockSupabase.db.document_chunks.length;

    await expect(
      replaceDocumentPlan(makePlan([]), 'knowledge_explorer', TEST_USER_ID),
    ).rejects.toThrow(/no chunks; refusing to erase/);

    await expect(
      replaceDocumentPlan(makePlan(['whatever'], { documents: [] }), 'knowledge_explorer', TEST_USER_ID),
    ).rejects.toThrow(/no documents/);

    expect(mockSupabase.db.document_chunks).toHaveLength(chunkCount);
    expect(mockSupabase.deletes).toHaveLength(0);
  });

  it('rejects an unlicensed or non-private plan before any write', async () => {
    await expect(
      replaceDocumentPlan(
        makePlan(['x'], { license_confirmed: false }),
        'knowledge_explorer',
        TEST_USER_ID,
      ),
    ).rejects.toThrow(/not license-confirmed/);

    await expect(
      replaceDocumentPlan(
        makePlan(['x'], { default_source_status: 'OFFICIAL' as 'USER_PRIVATE' }),
        'knowledge_explorer',
        TEST_USER_ID,
      ),
    ).rejects.toThrow(/not USER_PRIVATE/);

    expect(mockSupabase.db.documents).toHaveLength(0);
    expect(mockSupabase.db.document_chunks).toHaveLength(0);
  });

  it('writes UUID ids, owner, portal, USER_PRIVATE scope and provenance across all three portals', async () => {
    for (const portal of ['high_school', 'university', 'knowledge_explorer'] as const) {
      mockSupabase.reset();

      await replaceDocumentPlan(makePlan(['alpha', 'beta']), portal, TEST_USER_ID);
      await replaceDocumentPlan(makePlan(['alpha changed']), portal, TEST_USER_ID);

      const docRow = mockSupabase.db.documents[0];
      const chunkRows = mockSupabase.db.document_chunks;
      expect(docRow.id).toMatch(UUID_PATTERN);
      expect(docRow.user_id).toBe(TEST_USER_ID);
      expect(docRow.portal_type).toBe(portal);
      expectOnlyColumns(docRow, DOCUMENT_COLUMNS);

      expect(chunkRows).toHaveLength(1);
      const row = chunkRows[0];
      expect(row.id).toMatch(UUID_PATTERN);
      expect(row.document_id).toBe(docRow.id);
      expect(row.user_id).toBe(TEST_USER_ID);
      expect(row.portal_type).toBe(portal);
      expect(row.curriculum_scope).toBe('USER_PRIVATE');
      expect(row.metadata.sourceStatus).toBe('USER_PRIVATE');
      expect(row.metadata.provenance).toBe('user_imported');
      expect(row.metadata.source).toBe('knowledge_explorer');
      expect(row.vector_namespace).toBe(`portal:${portal}`);
      expect(row.metadata.sourceDocument).toBe('sample.txt');
      expectOnlyColumns(row, CHUNK_COLUMNS);
    }
  });

  it('gives repeated identical paragraphs unique ids so a replacement cannot collide', async () => {
    const repeated = ['same paragraph', 'same paragraph', 'same paragraph'];
    await replaceDocumentPlan(makePlan(repeated), 'knowledge_explorer', TEST_USER_ID);

    const ids = mockSupabase.db.document_chunks.map((row) => row.id);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });

  it('never deletes another user\'s chunks and refuses a mismatched owner', async () => {
    await replaceDocumentPlan(makePlan(['user a old']), 'knowledge_explorer', TEST_USER_ID);

    mockSupabase.user = { id: OTHER_USER_ID, email: 'other@example.com' };
    await replaceDocumentPlan(makePlan(['user b content'], {}, 'other.txt'), 'knowledge_explorer', OTHER_USER_ID);
    mockSupabase.user = { id: TEST_USER_ID, email: 'student@example.com' };

    await replaceDocumentPlan(makePlan(['user a new']), 'knowledge_explorer', TEST_USER_ID);

    const userB = mockSupabase.db.document_chunks.filter((row) => row.user_id === OTHER_USER_ID);
    expect(userB.map((row) => row.content)).toEqual(['user b content']);

    const documentB = stableDocumentId('other.txt');
    await expect(
      Database.governedDeleteDocumentChunks({
        userId: OTHER_USER_ID,
        portalType: 'knowledge_explorer',
        documentId: documentB,
        ids: userB.map((row) => row.id),
      }),
    ).rejects.toThrow(/does not match the authenticated user/);

    expect(
      mockSupabase.db.document_chunks.filter((row) => row.user_id === OTHER_USER_ID),
    ).toHaveLength(1);
  });

  it('refuses unscoped deletes', async () => {
    await replaceDocumentPlan(makePlan(['one', 'two']), 'knowledge_explorer', TEST_USER_ID);
    const documentId = stableDocumentId('sample.txt');
    const ids = mockSupabase.db.document_chunks.map((row) => row.id);
    const deletesBefore = mockSupabase.deletes.length;

    await expect(
      Database.governedDeleteDocumentChunks({
        userId: '',
        portalType: 'knowledge_explorer',
        documentId,
        ids,
      }),
    ).rejects.toThrow(/requires an owner/);

    await expect(
      Database.governedDeleteDocumentChunks({
        userId: TEST_USER_ID,
        portalType: 'knowledge_explorer',
        documentId: '',
        ids,
      }),
    ).rejects.toThrow(/requires a document id/);

    await expect(
      Database.governedDeleteDocumentChunks({
        userId: TEST_USER_ID,
        portalType: 'not_a_portal' as never,
        documentId,
        ids,
      }),
    ).rejects.toThrow();

    expect(mockSupabase.deletes.length).toBe(deletesBefore);
    expect(mockSupabase.db.document_chunks).toHaveLength(2);
  });

  it('treats deleting an already-absent id as a no-op', async () => {
    await replaceDocumentPlan(makePlan(['one']), 'knowledge_explorer', TEST_USER_ID);
    const documentId = stableDocumentId('sample.txt');

    const deleted = await Database.governedDeleteDocumentChunks({
      userId: TEST_USER_ID,
      portalType: 'knowledge_explorer',
      documentId,
      ids: ['00000000-0000-4000-8000-000000000000'],
    });

    expect(deleted).toBe(0);
    expect(mockSupabase.db.document_chunks).toHaveLength(1);
  });

  it('does not echo chunk content, secrets or PII in replacement errors', async () => {
    const secret = `sk-${'1234567890abcdef'.repeat(2)}`;
    const pii = 'learner@example.com';
    await replaceDocumentPlan(makePlan(['safe content']), 'knowledge_explorer', TEST_USER_ID);

    mockSupabase.failNext('document_chunks', 'upsert', 'simulated write failure');
    let message = '';
    try {
      await replaceDocumentPlan(
        makePlan([`secret ${secret}`, `contact ${pii}`]),
        'knowledge_explorer',
        TEST_USER_ID,
      );
    } catch (err) {
      message = err instanceof Error ? err.message : String(err);
    }

    expect(message).toMatch(/GOVERNANCE ERROR/);
    expect(message).not.toContain(secret);
    expect(message).not.toContain(pii);
    expect(message).not.toContain('1234567890abcdef');
  });
});

/** Mirrors the importer's deterministic document id without importing a
 *  private helper: same seed → same UUID. */
function stableDocumentId(document: string): string {
  return stableHashId(`docs/rag-sources|${document}`);
}
