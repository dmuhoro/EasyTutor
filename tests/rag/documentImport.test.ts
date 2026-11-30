import { describe, expect, it, beforeEach } from 'vitest';
import {
  validateDocument,
  findSecrets,
  findPii,
  chunkText,
  sha256,
  MAX_DOCUMENT_BYTES,
  MAX_CHUNK_CHARS,
  CHUNK_OVERLAP_CHARS,
} from '../../src/rag/documentProcessor';
import { mockSupabase, TEST_USER_ID } from '../utils/mockSupabase';
import { importDocumentPlan } from '../../scripts/rag/governedImporter';
import type { ImportPlan } from '../../scripts/rag/governedImporter';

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

  it('findSecrets returns abbreviated matches', () => {
    const keyPrefix = 'sk-';
    const keyBody = '1234567890abcdef1234567890abcdef';
    const found = findSecrets(keyPrefix + keyBody);
    expect(found.length).toBe(2);
    expect(found[0]).toBe('sk-12345…');
  });

  it('findPii returns abbreviated matches', () => {
    const found = findPii('user@example.com');
    expect(found.length).toBe(1);
    expect(found[0]).toBe('user@example…');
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

  it('produces unique chunk IDs', () => {
    const text = 'Paragraph one.\n\nParagraph two.\n\nParagraph three.';
    const chunks = chunkText(text, 'doc-test-abc123');
    const ids = chunks.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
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

  it('writes each document through the governed boundary with USER_PRIVATE marking', async () => {
    const plan = makePlan();
    const result = await importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    expect(result.total_chunks).toBe(2);
    expect(result.errors).toHaveLength(0);

    const docRow = mockSupabase.db.documents[0];
    expect(docRow.title).toBe('sample.txt');
    expect(docRow.source_status).toBe('USER_PRIVATE');
    expect(docRow.provenance).toBe('user_imported');
    expect(docRow.user_id).toBe(TEST_USER_ID);
    expect(docRow.portal_type).toBe('knowledge_explorer');
    expect(docRow.size_bytes).toBe(42);
  });

  it('writes each chunk through the governed boundary with USER_PRIVATE marking', async () => {
    const plan = makePlan();
    await importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    const chunkRows = mockSupabase.db.document_chunks;
    expect(chunkRows).toHaveLength(2);

    for (const row of chunkRows) {
      expect(row.source_status).toBe('USER_PRIVATE');
      expect(row.provenance).toBe('user_imported');
      expect(row.user_id).toBe(TEST_USER_ID);
      expect(row.portal_type).toBe('knowledge_explorer');
      expect(row.chunk_id).toMatch(/^chunk-/);
      expect(typeof row.content).toBe('string');
      expect(typeof row.chunk_index).toBe('number');
    }

    expect(chunkRows[0].chunk_index).toBe(0);
    expect(chunkRows[1].chunk_index).toBe(1);
  });

  it('uses matchFields for idempotent upsert on documents', async () => {
    const plan = makePlan();
    await importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    // Second import of the same plan should upsert (not duplicate)
    await importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID);

    expect(mockSupabase.db.documents).toHaveLength(1);
    expect(mockSupabase.db.document_chunks).toHaveLength(2);
  });

  it('fails closed when a governed write fails', async () => {
    mockSupabase.failNext('documents', 'upsert', 'row-level security policy violation', '42501');
    const plan = makePlan();

    await expect(importDocumentPlan(plan, 'knowledge_explorer', TEST_USER_ID)).rejects.toThrow(
      /GOVERNANCE ERROR/,
    );
    // No partial data should remain because the document write failed
    expect(mockSupabase.db.documents).toHaveLength(0);
  });

  it('works across all three portal types', async () => {
    const plan = makePlan();
    for (const portal of ['high_school', 'university', 'knowledge_explorer'] as const) {
      mockSupabase.reset();
      await importDocumentPlan(plan, portal, TEST_USER_ID);
      expect(mockSupabase.db.documents[0].portal_type).toBe(portal);
    }
  });
});
