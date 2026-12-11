/**
 * Document processing for RAG import (Layer B).
 *
 * Shared validation and chunking logic used by scripts/rag/import-documents.mjs
 * (duplicated there as pure Node ESM) and by tests/rag/documentImport.test.ts.
 * No third-party, copyrighted or official material may be processed without
 * a written licence/rights basis and a named human reviewer.
 */
import { createHash } from 'node:crypto';
import type { ChunkMetadata } from '../../lib/knowledge';

export interface ValidationIssue {
  code: string;
  detail: string;
}

export interface DocumentChunk {
  id: string;
  content: string;
  index: number;
  size_chars: number;
  /**
   * Optional chunk metadata. Typed as the shared `ChunkMetadata` so the
   * industrial `domainNode` is the one `DomainNodeId` — never a copy.
   */
  metadata?: ChunkMetadata;
}

export const MAX_DOCUMENT_BYTES = 1_048_576; // 1 MiB
export const MAX_CHUNK_CHARS = 1200;
export const CHUNK_OVERLAP_CHARS = 100;

export const SECRET_PATTERNS: ReadonlyArray<{ code: string; pattern: RegExp }> = [
  { code: 'openai_key', pattern: /sk-[A-Za-z0-9]{20,}/g },
  { code: 'publishable_key', pattern: /pk_[A-Za-z0-9]{20,}/g },
  { code: 'aws_access_key', pattern: /AKIA[0-9A-Z]{16}/g },
  { code: 'github_token', pattern: /ghp_[A-Za-z0-9]{20,}/g },
  { code: 'jwt', pattern: /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g },
  { code: 'raw_hex_secret', pattern: /[0-9a-f]{32,}/gi },
];

export const PII_PATTERNS: ReadonlyArray<{ code: string; pattern: RegExp }> = [
  { code: 'email', pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { code: 'phone', pattern: /\b\d{3}[-.]\d{3}[-.]\d{4}\b/g },
  { code: 'card_like_number', pattern: /\b\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}\b/g },
];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

// Never echo matched material: a rejection message that repeats a secret or
// PII turns a fail-closed gate into a leak. Only the pattern label is returned.
export function findSecrets(content: string): string[] {
  const found = new Set<string>();
  for (const { code, pattern } of SECRET_PATTERNS) {
    if (content.match(pattern)) found.add(code);
  }
  return [...found];
}

export function findPii(content: string): string[] {
  const found = new Set<string>();
  for (const { code, pattern } of PII_PATTERNS) {
    if (content.match(pattern)) found.add(code);
  }
  return [...found];
}

export function validateDocument(content: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const secrets = findSecrets(content);
  if (secrets.length > 0) {
    issues.push({ code: 'SECRET_DETECTED', detail: `possible secret(s): ${secrets.join(', ')}` });
  }

  const pii = findPii(content);
  if (pii.length > 0) {
    issues.push({ code: 'PII_DETECTED', detail: `possible PII: ${pii.join(', ')}` });
  }

  return issues;
}

export function chunkText(text: string, docId: string): DocumentChunk[] {
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const chunks: DocumentChunk[] = [];
  let index = 0;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (trimmed.length <= MAX_CHUNK_CHARS) {
      const chunkIndex = index++;
      chunks.push({
        id: `chunk-${docId}-${sha256(`${chunkIndex}:${trimmed}`).slice(0, 12)}`,
        content: trimmed,
        index: chunkIndex,
        size_chars: trimmed.length,
      });
    } else {
      let offset = 0;
      while (offset < trimmed.length) {
        const chunkIndex = index++;
        const piece = trimmed.slice(offset, offset + MAX_CHUNK_CHARS);
        chunks.push({
          id: `chunk-${docId}-${sha256(`${chunkIndex}:${piece}`).slice(0, 12)}`,
          content: piece,
          index: chunkIndex,
          size_chars: piece.length,
        });
        offset += MAX_CHUNK_CHARS - CHUNK_OVERLAP_CHARS;
      }
    }
  }

  return chunks;
}
