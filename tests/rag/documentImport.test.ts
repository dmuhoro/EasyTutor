import { describe, expect, it, beforeEach } from 'vitest';
import {
  validateDocument,
  findSecrets,
  findPii,
  chunkText,
  sha256,
  CHUNK_OVERLAP_CHARS,
} from '../../src/rag/documentProcessor';
import { mockSupabase, TEST_USER_ID } from '../utils/mockSupabase';
import { importDocumentPlan } from '../../scripts/rag/governedImporter';
import type { ImportPlan } from '../../scripts/rag/governedImporter';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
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

function makePlan(overrides: Partial<ImportPlan> = {}): ImportPlan {
  return {
    generated_at: '2026-11-30T00:00:00.000Z',
    source_dir: 'docs/rag-sources',
    license_confirmed: true,
    total_documents: 1,
    total_chunks: 2,
    default_source_status: 'USER_PRIVATE',
    provenance: 'user_imported',
    governed_write_target: ['documents', 'document_chunks'],
    documents: [
      {
        document: 'sample.txt',
        size_bytes: 42,
        source_status: 'USER_PRIVATE',
        provenance: 'user_imported',
        chunks: [
          { id: 'chunk-doc-sample-abcdef123456', content: 'Hello world', index: 0, size_chars: 11 },
          { id: 'chunk-doc-sample-789abcdef012', content: 'Second chunk', index: 1, size_chars: 12 },
        ],
      },
    ],
    ...overrides,
  };
}

describe('document validation', () => {
  it('accepts clean German text without secrets or PII', () => {
    const content = 'Der schnelle braune Fuchs springt über den faulen Hund.';
    expect(validateDocument(content)).toEqual([]);
  });

  it('rejects content containing OpenAI-style API keys', () => {
    const keyPrefix = 'sk-';
    const keyBody = '1234567890abcdef1234567890abcdef';
    const issues = validateDocument('My key is ' + keyPrefix + keyBody + '.');
    expect(issues.some((i) => i.code === 'SECRET_DETECTED')).toBe(true);
  });

  it('rejects content containing GitHub personal tokens', () => {
    const issues = validateDocument('Token: ghp_1234567890abcdef1234567890abcdef12.');
    expect(issues.some((i) => i.code === 'SECRET_DETECTED')).toBe(true);
  });

  it('rejects content containing JWTs', () => {
    const issues = validateDocument('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNtPgB9zZ');
    expect(issues.some((i) => i.code === 'SECRET_DETECTED')).toBe(true);
  });

  it('rejects content containing email addresses (PII)', () => {
    const issues = validateDocument('Contact me at user@example.com for details.');
    expect(issues.some((i) => i.code === 'PII_DETECTED')).toBe(true);
  });

  it('rejects content containing phone numbers (PII)', () => {
    const issues = validateDocument('Call 555-123-4567 for support.');
    expect(issues.some((i) => i.code === 'PII_DETECTED')).toBe(true);
  });

  it('findSecrets returns pattern labels without echoing key material', () => {
    const keyPrefix = 'sk-';
    const keyBody = '1234567890abcdef1234567890abcdef';
    const raw = keyPrefix + keyBody;
    const found = findSecrets(raw);
    expect(found).toContain('openai_key');
    expect(found.join(' ')).not.toContain(keyBody);
    expect(found.join(' ')).not.toContain(keyPrefix);

    const detail = validateDocument(`My key is ${raw}.`).find((issue) => issue.code === 'SECRET_DETECTED')?.detail;
    expect(detail).toBeDefined();
    expect(detail).not.toContain(keyBody);
    expect(detail).not.toContain(keyPrefix);
  });

  it('findPii returns pattern labels without echoing PII', () => {
    const raw = 'user@example.com';
    const found = findPii(raw);
    expect(found).toEqual(['email']);
    expect(found.join(' ')).not.toContain(raw);

    const detail = validateDocument(`Contact me at ${raw} for details.`).find(
      (issue) => issue.code === 'PII_DETECTED',
    )?.detail;
    expect(detail).toBeDefined();
    expect(detail).not.toContain(raw);
    expect(detail).not.toContain('user@');
  });

  it('does not flag normal German words as secrets', () => {
    const content = 'Der Schlüssel ist sicher und das Passwort ist nicht im Text.';
    expect(findSecrets(content)).toEqual([]);
    expect(findPii(content)).toEqual([]);
  });
});

describe('deterministic chunking', () => {
  it('produces the same chunks for the same input', () => {
    const text = 'First paragraph.\n\nSecond paragraph with more content.';
    const docId = 'doc-test-abc123';
    const a = chunkText(text, docId);
    const b = chunkText(text, docId);
    expect(a).toEqual(b);
  });

  it('produces unique chunk IDs, including repeated identical paragraphs', () => {
    const text = 'Paragraph one.\n\nParagraph two.\n\nSame paragraph.\n\nSame paragraph.';
    const chunks = chunkText(text, 'doc-test-abc123');
    const ids = chunks.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(chunks).toHaveLength(4);
  });

  it('assigns sequential chunk indices starting at 0', () => {
    const chunks = chunkText('A.\n\nB.\n\nC.', 'doc-test-abc123');
    expect(chunks.map((c) => c.index)).toEqual([0, 1, 2]);
  });

  it('preserves content across chunks', () => {
    const text = 'Alpha beta gamma.\n\nDelta epsilon zeta.';
    const chunks = chunkText(text, 'doc-test-abc123');
    expect(chunks[0].content).toBe('Alpha beta gamma.');
    expect(chunks[1].content).toBe('Delta epsilon zeta.');
  });

  it('splits long paragraphs with overlap', () => {
    const longPara = 'x'.repeat(2500);
    const chunks = chunkText(longPara, 'doc-test-abc123');
    expect(chunks.length).toBeGreaterThan(1);
    // Overlap: consecutive chunks share some content
    const tail = chunks[0].content.slice(-CHUNK_OVERLAP_CHARS * 2);
    expect(chunks[1].content.startsWith(tail.slice(0, CHUNK_OVERLAP_CHARS))).toBe(true);
  });

  it('derives stable IDs from content hash', () => {
    const chunks = chunkText('Deterministic content.', 'doc-stable-123');
    expect(chunks[0].id).toMatch(/^chunk-doc-stable-123-[0-9a-f]{12}$/);
  });

  it('ignores empty paragraphs', () => {
    const chunks = chunkText('Real content.\n\n\n\n\nAlso real.', 'doc-test-abc123');
    expect(chunks.map((c) => c.content)).toEqual(['Real content.', 'Also real.']);
  });
});

describe('sha256', () => {
  it('produces a 64-character hex digest', () => {
    const digest = sha256('hello');
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is deterministic', () => {
    expect(sha256('same input')).toBe(sha256('same input'));
  });
});

describe('governed importer', () => {
  beforeEach(() => {
    mockSupabase.reset();
  });

  it('refuses to import a plan that is not license-confirmed', async () => {
    const plan = makePlan({ license_confirmed: false });
    await expect(importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID)).rejects.toThrow(
      /not license-confirmed/,
    );
    expect(mockSupabase.db.documents).toHaveLength(0);
    expect(mockSupabase.db.document_chunks).toHaveLength(0);
  });

  it('refuses to import a plan that is not USER_PRIVATE by default', async () => {
    const plan = makePlan({ default_source_status: 'OFFICIAL' as 'USER_PRIVATE' });
    await expect(importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID)).rejects.toThrow(
      /not USER_PRIVATE/,
    );
    expect(mockSupabase.db.documents).toHaveLength(0);
    expect(mockSupabase.db.document_chunks).toHaveLength(0);
  });

  it('writes each document through the governed boundary using only real schema columns', async () => {
    const plan = makePlan();
    const result = await importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    expect(result.total_chunks).toBe(2);
    expect(result.errors).toHaveLength(0);

    const docRow = mockSupabase.db.documents[0];
    expect(docRow.id).toMatch(UUID_PATTERN);
    expect(docRow.title).toBe('sample.txt');
    expect(docRow.user_id).toBe(TEST_USER_ID);
    expect(docRow.portal_type).toBe('knowledge_explorer');
    expectOnlyColumns(docRow, DOCUMENT_COLUMNS);
  });

  it('writes each chunk through the governed boundary with UUID ids, owner portal and USER_PRIVATE scope', async () => {
    const plan = makePlan();
    await importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    const docRow = mockSupabase.db.documents[0];
    const chunkRows = mockSupabase.db.document_chunks;
    expect(chunkRows).toHaveLength(2);

    for (const row of chunkRows) {
      expect(row.id).toMatch(UUID_PATTERN);
      expect(row.document_id).toBe(docRow.id);
      expect(row.user_id).toBe(TEST_USER_ID);
      expect(row.portal_type).toBe('knowledge_explorer');
      expect(row.curriculum_scope).toBe('USER_PRIVATE');
      expect(row.metadata.sourceStatus).toBe('USER_PRIVATE');
      expect(row.metadata.provenance).toBe('user_imported');
      // These fields are stamped by the real storeChunks ingestion path, so
      // their presence proves the importer did not write a private schema.
      expect(row.metadata.source).toBe('knowledge_explorer');
      expect(row.vector_namespace).toBe('portal:knowledge_explorer');
      expect(typeof row.content).toBe('string');
      expectOnlyColumns(row, CHUNK_COLUMNS);
    }

    expect(chunkRows[0].metadata.chunkIndex).toBe(0);
    expect(chunkRows[1].metadata.chunkIndex).toBe(1);
  });

  it('uses matchFields for idempotent upsert on documents', async () => {
    const plan = makePlan();
    await importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    // Second import of the same plan should upsert (not duplicate)
    await importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    expect(mockSupabase.db.documents).toHaveLength(1);
    expect(mockSupabase.db.document_chunks).toHaveLength(2);
  });

  it('fails closed when a document or chunk governed write fails', async () => {
    const plan = makePlan();

    mockSupabase.failNext('documents', 'upsert', 'row-level security policy violation', '42501');
    await expect(importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID)).rejects.toThrow(
      /GOVERNANCE ERROR/,
    );
    // No partial data should remain because the document write failed.
    expect(mockSupabase.db.documents).toHaveLength(0);

    mockSupabase.reset();
    mockSupabase.failNext('document_chunks', 'upsert', 'row-level security policy violation', '42501');
    mockSupabase.failNext('document_chunks', 'upsert', 'row-level security policy violation', '42501');
    await expect(importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID)).rejects.toThrow(
      /GOVERNANCE ERROR/,
    );
    // storeChunks records the chunk failure instead of silently dropping it;
    // the importer turns that into an explicit rejection. The parent document
    // row may exist, but no chunk was silently accepted.
    expect(mockSupabase.db.document_chunks).toHaveLength(0);
  });

  it('works across all three portal types', async () => {
    const plan = makePlan();
    for (const portal of ['high_school', 'university', 'knowledge_explorer'] as const) {
      mockSupabase.reset();
      await importDocumentPlan(plan, portal, TEST_USER_ID);
      expect(mockSupabase.db.documents[0].portal_type).toBe(portal);
    }
  });

  it('threads tier and domain node keys into every chunk metadata (Sprint D)', async () => {
    const plan = makePlan({
      documents: [
        {
          ...makePlan().documents[0],
          tier: 'diploma',
          domainNode: 'factory_ops',
        },
      ],
    });
    const result = await importDocumentPlan(plan, 'university', TEST_USER_ID);

    expect(result.total_chunks).toBe(2);
    expect(mockSupabase.db.document_chunks).toHaveLength(2);
    for (const row of mockSupabase.db.document_chunks) {
      expect(row.metadata.tier).toBe('diploma');
      expect(row.metadata.domainNode).toBe('factory_ops');
      // The license and privacy contract is unchanged by the new keys.
      expect(row.metadata.sourceStatus).toBe('USER_PRIVATE');
      expect(row.curriculum_scope).toBe('USER_PRIVATE');
    }
  });

  it('omits tier and domain node keys when the plan carries none (Sprint D defaults)', async () => {
    await importDocumentPlan(makePlan(), 'university', TEST_USER_ID);

    for (const row of mockSupabase.db.document_chunks) {
      expect('tier' in row.metadata).toBe(false);
      expect('domainNode' in row.metadata).toBe(false);
    }
  });

  it('refuses unknown tier or domain node keys before any write (Sprint D red)', async () => {
    const badTier = makePlan({
      documents: [{ ...makePlan().documents[0], tier: 'masters' as 'diploma' }],
    });
    await expect(importDocumentPlan(badTier, 'university', TEST_USER_ID)).rejects.toThrow(
      /unknown mechatronics tier/,
    );

    mockSupabase.reset();
    const badNode = makePlan({
      documents: [{ ...makePlan().documents[0], domainNode: 'engine_room' as 'factory_ops' }],
    });
    await expect(importDocumentPlan(badNode, 'university', TEST_USER_ID)).rejects.toThrow(
      /unknown industrial domain node/,
    );

    expect(mockSupabase.db.documents).toHaveLength(0);
    expect(mockSupabase.db.document_chunks).toHaveLength(0);
  });

  it('still refuses an unlicensed plan that carries tier keys (license first, Sprint D)', async () => {
    const plan = makePlan({
      license_confirmed: false,
      documents: [{ ...makePlan().documents[0], tier: 'diploma', domainNode: 'factory_ops' }],
    });
    await expect(importDocumentPlan(plan, 'university', TEST_USER_ID)).rejects.toThrow(
      /not license-confirmed/,
    );
    expect(mockSupabase.db.documents).toHaveLength(0);
    expect(mockSupabase.db.document_chunks).toHaveLength(0);
  });
});
