#!/usr/bin/env node
/**
 * RAG source import planner (Layer B).
 *
 * Reads source documents from docs/rag-sources/, validates them, splits them
 * into deterministic chunks and emits an import plan. No document is imported
 * without --license-confirmed. No write to the governed database happens here
 * — execution through Database.governedWrite is a separate app-context step
 * (see scripts/rag/governedImporter.ts and tests/rag/documentImport.test.ts).
 *
 * All imported content is marked USER_PRIVATE by default. No third-party,
 * copyrighted or official material may be placed in docs/rag-sources/ without
 * a written licence/rights basis and a named human reviewer.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

const DEFAULT_SOURCE_DIR = path.join(ROOT, 'docs', 'rag-sources');
const DEFAULT_OUTPUT = path.join(ROOT, 'docs', 'evidence', 'S101-B-import-plan.json');
const MAX_DOCUMENT_BYTES = 1_048_576; // 1 MiB
const MAX_CHUNK_CHARS = 1200;
const CHUNK_OVERLAP_CHARS = 100;

const SECRET_PATTERNS = [
  { code: 'openai_key', pattern: /sk-[A-Za-z0-9]{20,}/g },
  { code: 'publishable_key', pattern: /pk_[A-Za-z0-9]{20,}/g },
  { code: 'aws_access_key', pattern: /AKIA[0-9A-Z]{16}/g },
  { code: 'github_token', pattern: /ghp_[A-Za-z0-9]{20,}/g },
  { code: 'jwt', pattern: /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g },
  { code: 'raw_hex_secret', pattern: /[0-9a-f]{32,}/gi },
];

const PII_PATTERNS = [
  { code: 'email', pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { code: 'phone', pattern: /\b\d{3}[-.]\d{3}[-.]\d{4}\b/g },
  { code: 'card_like_number', pattern: /\b\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}\b/g },
];

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function sha256(content) {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

function chunkText(text, docId) {
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const chunks = [];
  let index = 0;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (trimmed.length <= MAX_CHUNK_CHARS) {
      const chunkIndex = index++;
      chunks.push({
        id: `chunk-${docId}-${sha256(`${chunkIndex}:${trimmed}`).slice(0, 12)}`,
        content: trimmed,
        index: chunkIndex,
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
        });
        offset += MAX_CHUNK_CHARS - CHUNK_OVERLAP_CHARS;
      }
    }
  }

  return chunks;
}

function findSecrets(content) {
  const found = new Set();
  for (const { code, pattern } of SECRET_PATTERNS) {
    if (content.match(pattern)) found.add(code);
  }
  return [...found];
}

function findPii(content) {
  const found = new Set();
  for (const { code, pattern } of PII_PATTERNS) {
    if (content.match(pattern)) found.add(code);
  }
  return [...found];
}

function validateDocument(filePath, content) {
  const issues = [];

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

function parseArgs(argv) {
  let licenseConfirmed = false;
  let execute = false;
  let sourceDir = DEFAULT_SOURCE_DIR;
  let output = DEFAULT_OUTPUT;

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--license-confirmed') licenseConfirmed = true;
    else if (arg === '--execute') execute = true;
    else if (arg === '--dry-run') execute = false;
    else if (arg.startsWith('--source-dir=')) sourceDir = arg.slice('--source-dir='.length);
    else if (arg.startsWith('--output=')) output = arg.slice('--output='.length);
    else {
      console.error(`[IMPORT] Unknown argument: ${arg}`);
      process.exit(2);
    }
  }

  return { licenseConfirmed, execute, sourceDir, output };
}

async function main() {
  const { licenseConfirmed, execute, sourceDir, output } = parseArgs(process.argv);

  if (!licenseConfirmed) {
    console.error('[IMPORT] Blocked: --license-confirmed is required. No document will be read, validated or planned without it.');
    console.error('[IMPORT] Place licence-cleared documents under docs/rag-sources/ and re-run with --license-confirmed.');
    process.exit(1);
  }

  if (!fs.existsSync(sourceDir)) {
    console.error(`[IMPORT] Source directory does not exist: ${sourceDir}`);
    console.error('[IMPORT] Create docs/rag-sources/ and add licence-cleared documents, then re-run.');
    process.exit(1);
  }

  const entries = fs.readdirSync(sourceDir, { withFileTypes: true });
  const files = entries.filter((e) => e.isFile() && (e.name.endsWith('.txt') || e.name.endsWith('.md')));

  if (files.length === 0) {
    console.error(`[IMPORT] No .txt or .md documents found in ${sourceDir}`);
    console.error('[IMPORT] Add licence-cleared source documents and re-run with --license-confirmed.');
    process.exit(1);
  }

  const plan = [];

  for (const file of files) {
    const filePath = path.join(sourceDir, file.name);
    const stat = fs.statSync(filePath);

    if (stat.size > MAX_DOCUMENT_BYTES) {
      console.error(`[IMPORT] Rejected ${file.name}: ${stat.size} bytes exceeds ${MAX_DOCUMENT_BYTES} byte limit`);
      process.exit(1);
    }

    const content = fs.readFileSync(filePath, 'utf8');
    const issues = validateDocument(filePath, content);
    if (issues.length > 0) {
      console.error(`[IMPORT] Rejected ${file.name}: ${issues.map((i) => i.code + ':' + i.detail).join('; ')}`);
      process.exit(1);
    }

    const docId = `doc-${slugify(file.name.replace(/\.[^/.]+$/, ''))}-${sha256(content).slice(0, 12)}`;
    const chunks = chunkText(content, docId);

    plan.push({
      document: file.name,
      size_bytes: stat.size,
      source_status: 'USER_PRIVATE',
      provenance: 'user_imported',
      chunks: chunks.map((c) => ({ ...c, size_chars: c.content.length })),
    });
  }

  const totalChunks = plan.reduce((sum, d) => sum + d.chunks.length, 0);
  const manifest = {
    generated_at: new Date().toISOString(),
    source_dir: sourceDir,
    license_confirmed: true,
    total_documents: plan.length,
    total_chunks: totalChunks,
    default_source_status: 'USER_PRIVATE',
    provenance: 'user_imported',
    governed_write_target: ['documents', 'document_chunks'],
    documents: plan,
  };

  if (execute) {
    fs.writeFileSync(output, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`[IMPORT] Plan written to ${output} (${plan.length} documents, ${totalChunks} chunks, all USER_PRIVATE)`);
    console.log('[IMPORT] This is a plan only. Governed database writes are executed through scripts/rag/governedImporter.ts in the app context.');
  } else {
    console.log(JSON.stringify(manifest, null, 2));
  }
}

main().catch((err) => {
  console.error('[IMPORT] Fatal:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
