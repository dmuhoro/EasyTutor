# Sprint 101 Layer B — RAG source import staging (gate-safe, not executed)

**Date:** 2026-12-01 · **Status:** ENGINEERING CORRECTED TO THE REAL SCHEMA, IMPORT BLOCKED ON OWNER INPUT

## What was built (gate-safe engineering only)

| Artifact | Purpose |
|---|---|
| `src/rag/documentProcessor.ts` | Shared validation (secrets/PII detection) and deterministic chunking. Rejection labels identify the pattern only; matched secret/PII material is never echoed. Chunk IDs include the chunk ordinal so repeated identical paragraphs cannot collide. |
| `scripts/rag/import-documents.mjs` | Pure Node ESM import plan generator; reads `.txt`/`.md` from `docs/rag-sources/`, validates, chunks, emits JSON plan; requires `--license-confirmed` (fail-closed). Mirrors the validator/chunker behaviour above. |
| `scripts/rag/governedImporter.ts` | Routes the plan through the shipped `storeChunks` ingestion path (`lib/knowledge.ts`) to `documents` + `document_chunks`, which uses `Database.governedWrite`. Derives deterministic UUID document/chunk ids and puts `sourceStatus`, `provenance`, `chunkIndex` and source metadata in the JSONB `metadata` column. No invented schema columns. |
| `tests/rag/documentImport.test.ts` | Adversarial tests: secret/PII rejection without echo, deterministic unique chunk IDs including repeated paragraphs, real-schema column allowlist, UUID ids, `USER_PRIVATE` scope, owner/portal stamping, idempotent upsert, fail-closed on document and chunk write errors, all three portal types. |
| `docs/rag-sources/README.md` | Intake rules: no documents without a written licence/rights basis, USER_PRIVATE default, governed boundary only, `--license-confirmed` required. |

## Boundary correction (why the first Layer B merge was not accepted)

The first Layer B merge wrote `documents.source_status`, `documents.provenance`,
`documents.size_bytes`, `documents.source_dir`, `documents.generated_at`,
`document_chunks.chunk_id`, `document_chunks.chunk_index`,
`document_chunks.size_chars`, `document_chunks.source_document`,
`document_chunks.source_status` and `document_chunks.provenance`. Those columns do
not exist in the committed schema, and the plan's `chunk-…` strings were written
into a UUID primary key. The old mock accepted arbitrary columns, so the tests
passed while the real insertion would fail.

The corrected importer does not duplicate the ingestion write. It calls the
shipped `storeChunks` path, which already owns `documents` / `document_chunks`
governance, UUID ids, `USER_PRIVATE` scope and FTS/embedding handling. The test
allowlist is the real committed column set plus governed stamps.

## Observed red → green proof

Red control (base `78f0b06`, final test file): the targeted suite exited 1 with
**5 failed / 20 passed (25 tests)**. The five failures were:

1. `findSecrets` echoed abbreviated key material instead of returning the
   `openai_key` label.
2. `findPii` echoed abbreviated PII instead of returning the `email` label.
3. Repeated identical paragraphs produced 3 unique chunk IDs for 4 chunks.
4. The document row had no `id`, so no UUID existed for the primary key.
5. The chunk rows had no `id` UUIDs (they carried only `chunk_id` strings).

Green control (corrected tree): the same targeted suite passed **25/25**.

Planner fail-closed checks, exercised on a temporary directory outside the repo:

- no `--license-confirmed` → exit 1, no file read or plan emitted;
- missing source directory → exit 1;
- PII-bearing document → exit 1 with `PII_DETECTED:possible PII: email`
  (the address itself was not printed);
- repeated identical paragraphs → 3 chunks and 3 unique chunk IDs.

## Test results

- `validateDocument`: clean German text passes; API keys, JWTs, GitHub tokens,
  emails, phone numbers and card-like numbers are rejected by label only.
- `chunkText`: deterministic IDs (`chunk-{docId}-{sha256(index:content)}`),
  unique IDs for repeated paragraphs, sequential indices, overlap splitting for
  long paragraphs, empty paragraphs ignored.
- `importDocumentPlan`: requires `license_confirmed: true` and
  `default_source_status: 'USER_PRIVATE'`; writes through `storeChunks`;
  deterministic UUID ids; idempotent upsert; rejects on document or chunk write
  failure; works across `high_school`, `university`, `knowledge_explorer`.
- A failed import is rejected explicitly. The write is not claimed to be an
  atomic transaction: `storeChunks` records chunk failures and the importer
  throws with the document and failure count, so no failed chunk is silently
  accepted.
- Re-importing an unchanged plan is idempotent. Changed-content replacement is
  **not claimed**: stale-chunk cleanup after a changed source is not implemented
  and must be specified and tested before any real import.

## What was NOT done (honest blockers)

| Item | Status | Required input |
|---|---|---|
| Import any source document | **NOT EXECUTED** | `docs/rag-sources/` is empty; no licence-cleared documents supplied |
| Claim USER_PRIVATE import of third-party material | **NOT CLAIMED** | No DW, Goethe, telc, KICD or other copyrighted material present or implied |
| OFFICIAL or COMMUNITY provenance | **NOT CLAIMED** | All imports would be `USER_PRIVATE` / `user_imported` only |
| Promote to a new version/tag/release | **NOT EXECUTED** | Separate owner instruction required |

## Owner gate

Layer B cannot proceed past infrastructure until the owner supplies:

1. Licence-cleared documents in `docs/rag-sources/`
2. A written licence/rights basis
3. A named human reviewer

No import has been performed. No content has been imported. No OFFICIAL claim is made.
