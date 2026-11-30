# Sprint 101 Layer B — RAG source import staging (gate-safe, not executed)

**Date:** 2026-11-30 · **Status:** ENGINEERING DONE, IMPORT BLOCKED ON OWNER INPUT

## What was built (gate-safe engineering only)

| Artifact | Purpose |
|---|---|
| `src/rag/documentProcessor.ts` | Shared validation (secrets/PII detection) and deterministic chunking logic |
| `scripts/rag/import-documents.mjs` | Pure Node ESM import plan generator; reads `.txt`/`.md` from `docs/rag-sources/`, validates, chunks, emits JSON plan; requires `--license-confirmed` (fail-closed) |
| `scripts/rag/governedImporter.ts` | Writes an import plan through `Database.governedWrite` to `documents` + `document_chunks`; all rows stamped `source_status: 'USER_PRIVATE'`, `provenance: 'user_imported'`, owner `user_id`, portal type |
| `tests/rag/documentImport.test.ts` | Adversarial tests: secret/PII rejection, deterministic chunk IDs, uniqueness, governed-write USER_PRIVATE marking, owner/portal stamping, idempotent upsert, fail-closed on write error, all three portal types |
| `docs/rag-sources/README.md` | Intake rules: no documents without licence/rights basis, USER_PRIVATE default, governed boundary only, `--license-confirmed` required |

## What was NOT done (honest blockers)

| Item | Status | Required input |
|---|---|---|
| Import any source document | **NOT EXECUTED** | `docs/rag-sources/` is empty; no licence-cleared documents supplied |
| Claim USER_PRIVATE import of third-party material | **NOT CLAIMED** | No DW, Goethe, telc, KICD or other copyrighted material present or implied |
| OFFICIAL or COMMUNITY provenance | **NOT CLAIMED** | All imports would be `USER_PRIVATE` / `user_imported` only |
| Promote to a new version/tag/release | **NOT EXECUTED** | Separate owner instruction required |

## Test results

- `validateDocument`: clean German text passes; API keys, JWTs, GitHub tokens, emails, phone numbers and card-like numbers are rejected
- `chunkText`: deterministic IDs (`chunk-{docId}-{sha256}`), unique IDs, sequential indices, overlap splitting for long paragraphs, empty paragraphs ignored
- `importDocumentPlan`: requires `license_confirmed: true` and `default_source_status: 'USER_PRIVATE'`; writes documents with `user_id` and `portal_type` stamps; idempotent upsert via `matchFields`; fails closed on governed-write errors; works across `high_school`, `university`, `knowledge_explorer`

## Owner gate

Layer B cannot proceed past infrastructure until the owner supplies:
1. Licence-cleared documents in `docs/rag-sources/`
2. A written licence/rights basis
3. A named human reviewer

No import has been performed. No content has been imported. No OFFICIAL claim is made.
