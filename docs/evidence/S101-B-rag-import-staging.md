# Sprint 101 Layer B — RAG source import staging (gate-safe, not executed)

**Date:** 2026-12-01 · **Status:** REPLACEMENT SEMANTICS IMPLEMENTED AND PROVEN, REAL IMPORT STILL BLOCKED ON OWNER INPUT

## What was built (gate-safe engineering only)

| Artifact | Purpose |
|---|---|
| `src/rag/documentProcessor.ts` | Shared validation (secrets/PII detection) and deterministic chunking. Rejection labels identify the pattern only; matched secret/PII material is never echoed. Chunk IDs include the chunk ordinal so repeated identical paragraphs cannot collide. |
| `scripts/rag/import-documents.mjs` | Pure Node ESM import plan generator; reads `.txt`/`.md` from `docs/rag-sources/`, validates, chunks, emits JSON plan; requires `--license-confirmed` (fail-closed). Mirrors the validator/chunker behaviour above. |
| `scripts/rag/governedImporter.ts` | Routes the plan through the shipped `storeChunks` ingestion path (`lib/knowledge.ts`) to `documents` + `document_chunks`, which uses `Database.governedWrite`. Derives deterministic UUID document/chunk ids and puts `sourceStatus`, `provenance`, `chunkIndex` and source metadata in the JSONB `metadata` column. No invented schema columns. |
| `tests/rag/documentImport.test.ts` | Adversarial tests: secret/PII rejection without echo, deterministic unique chunk IDs including repeated paragraphs, real-schema column allowlist, UUID ids, `USER_PRIVATE` scope, owner/portal stamping, idempotent upsert, fail-closed on document and chunk write errors, all three portal types. |
| `scripts/rag/governedImporter.ts` (`replaceDocumentPlan`) | Opt-in changed-content replacement: writes all new chunks first, then deletes only stale ids; explicit throw on write or delete failure; empty replacement rejected. |
| `Database.governedDeleteDocumentChunks` | Owner + portal + document scoped delete; refuses unscoped calls and a mismatched owner; de-duplicates ids and batches at most 100 per request. |
| `tests/rag/documentReplacement.test.ts` | 16 replacement tests covering stale removal, idempotency, both failure orders, partial batches, empty replacement, all portals, two-user isolation, unscoped refusal, absent-id no-op and error hygiene. |
| `docs/adr/ADR-013-document-replacement-semantics.md` | Proposed spec for identity, stale detection, failure model, non-atomicity and concurrency limits. |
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
  implemented and tested through an explicit entry point (see the section below);
  the default `storeChunks` / `importDocumentPlan` upsert path is unchanged.

## Changed-content replacement semantics (ADR-013, 2026-12-01)

Spec: `docs/adr/ADR-013-document-replacement-semantics.md` (Proposed). The
replacement path is opt-in: `replaceDocumentPlan` writes through the same
`storeChunks` ingestion path, then deletes only the document's stale chunk ids
through `Database.governedDeleteDocumentChunks` (owner + portal + document id,
de-duplicated, batches of at most 100, unscoped calls refused). The default
`importDocumentPlan` path still upserts only.

### Red control (current import path, before the fix)

A temporary probe against the **existing** `importDocumentPlan` path (not a
missing-function failure) imported 3 chunks and then re-imported the same
document with 1 changed chunk:

```
tests/rag/documentReplace.redprobe.test.ts
× replacing a shrunk document removes the old chunks
  AssertionError: expected [...] to have a length of 1 but got 4
Test Files  1 failed (1)   Tests  1 failed (1)
```

4 rows = 3 stale + 1 new. This is the defect the ADR closes. The probe was
temporary and is not shipped.

### Green control (explicit replacement path)

`tests/rag/documentReplacement.test.ts` — **16/16 passed**. The file proves:

| Behaviour | Assertion |
|---|---|
| Default path unchanged | `importDocumentPlan` still leaves 4 rows after a shrinking re-import and issues no delete |
| Same-plan replay | counts unchanged, `stale_deleted = 0`, no delete call |
| Shrunk source | stale chunks removed, only the new chunk remains |
| Changed content, same length | all old ids removed, new set remains |
| New-write failure | no delete attempted, old chunks preserved, explicit throw; retry converges |
| Partial batch failure | first batch of 100 deleted, second fails, new chunk + 20 stale remain, explicit throw; retry converges to 1 |
| Stale-delete failure | new chunk kept, stale chunks kept, explicit throw |
| Batching | 120 stale ids → delete batches of exactly `[100, 20]`, never more than 100 |
| Empty replacement | empty document list or empty chunk list rejected before any write/delete |
| Unlicensed / non-private plan | rejected before any write |
| All three portals | UUID ids, owner, portal, `USER_PRIVATE`, provenance, JSONB metadata, real columns only |
| Repeated identical paragraphs | 3 identical paragraphs → 3 distinct chunk ids |
| Two users / two documents | replacing A deletes only A's chunks; B's chunk untouched; mismatched owner refused |
| Unscoped deletes | missing owner, missing document id, invalid portal all refused with no delete |
| Absent id | deleting an already-absent id returns 0 (no-op) |
| Error hygiene | replacement errors contain no chunk content, secret or PII |

### Real-stack proof (local Supabase / PostgREST + RLS)

- `supabase db reset --no-seed` — exit 0; the full committed migration chain
  applies on this branch.
- `bash scripts/security/run_rls_matrix_local.sh` — **`rows=251 pass=251
  fail=0 blocked=0`**. New assertions exercise the exact filter shape
  `governedDeleteDocumentChunks` issues:
  - owner delete of 2 stale ids in one document + portal → 2 deleted; a second
    document (same owner) and a second learner's document are untouched;
  - cross-owner delete → denied, 0 rows, both peer rows remain;
  - repeating the same delete → 0 (no-op);
  - wrong portal for the document → 0, row remains.
- Negative control: `RLS_PROOF_UNHARDENED=1 bash
  scripts/security/run_rls_matrix_local.sh` → `pass=73 fail=178`; the cross-owner
  delete succeeds and the harness exits 0 by reproducing the defect.
- RLS policy for owner delete already exists (`20261104_rls_hardening.sql`,
  `et_owner_delete` per owner table incl. `document_chunks`); **no migration was
  added and no hosted write was made**.

Replacement is deliberately **not atomic** and does not coordinate concurrent
replacements of the same document; both limits are recorded in ADR-013. A
transactional RPC would need a forward-only migration and an owner-approved
hosted apply, and is not authorised here.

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
