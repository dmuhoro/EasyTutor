# Sprint 101 — promotion proof and hosted infrastructure

**Date:** 2026-11-29 · **Spec chain:** `sprints/sprint_101_german_daily_learning_spec.md`,
`sprints/sprint_101_pilot_to_90.md`, `docs/adr/ADR-011-german-language-track.md`.
This is a documentation/verification layer: no product code is changed.

## Owner directive interpreted narrowly

The owner authorised the six owner-gated follow-ups from the post-release handover.
Execution was limited to tasks that can be proven at a real boundary without
inventing credentials, third-party rights, device state or human content review.

## Layer 1 — PR and CI proof · DONE

- PR #105 merged the tagged German line into `main`; green CI run
  `46292889285` on merge SHA `485bd79118bab52571e847562fe111676c5ea9ea`.
- PR #107 prepared source version `1.18.0`; green CI run `46294311104` on merge
  SHA `71b388fdf84b5d28e416fcc6f65ac08f703ea507`.
- PR #106 was closed as a duplicate; its failed Vercel preview check was not
  treated as a production failure.
- Evidence: `docs/evidence/S101-promotion-ci-deployment.md`.

## Layer 2 — hosted Supabase migration · VERIFIED

- Remote migration history includes `20261129`.
- A read-only hosted query observed
  `uq_learning_retention_natural_key` with definition
  `UNIQUE (user_id, subject_id, topic_id, subtopic_id, level)` and RLS enabled.
- No write, secret, token or learner datum was used or recorded.
- Evidence: `docs/evidence/S101-hosted-supabase-migration.md`.

## Layer 3 — merge/promotion decision · DONE

- Both pushes to `main` were green on their exact SHAs. No partial or red check
  was merged by this layer.
- No readiness row is promoted; this sprint records gate proof only.

## Layer 4 — user-visible production deployment · OBSERVED

- Production deployments for both exact `main` SHAs are `READY` and aliased to
  `easytutor-ten.vercel.app`.
- HTTP `200` observed on `/` and `/login`.
- No browser performance, device or live-user proof is claimed.

## Layer 5 — content, RAG source material and external registration · NOT EXECUTED

No 100-card generation, DW/Goethe import or KINAP registration was performed.
These need provenance, licence and human-review inputs before they can become a
spec-driven product layer. Evidence: `docs/evidence/S101-owner-task-triage.md`.

## Layer 6 — worktree/branch cleanup

Cleanup is an operational handover step after this proof is merged: remove the
temporary `easytutor-german` worktree and the merged `feat/daily-german-learning`,
`docs/s101-promotion-proof` and `docs/s101-final-closure` branch refs. The
original `/home/daniel-muhoro/workspace/projects/easytutor` worktree is never used
as an execution target and remains on `main`. No product or evidence file is
created for cleanup itself; the final handover records the observed result.

## Non-negotiables preserved

- Published tag `v1.17.0` was not moved or recreated.
- No test, threshold, matcher, budget or gate was weakened.
- No secret, live credential or learner datum was printed or committed.
- A stale doc/config claim is corrected in `STATUS.md`, `CHANGELOG.md` and
  `README.md` in the same change.

## Layer 7 — `v1.18.0` release close-out · DONE

- The owner supplied the exact command `TAG v1.18.0`. The tag was created only after
  re-resolving `origin/main` to `7f21700fe7fd4c541b4ad40728777335165405b7` and
  confirming no `v1.18.0` tag or release existed.
- Annotated tag object `a6d356599b8857666a9899f2d24ca44ddde9fce2`, peeled commit
  `7f21700fe7fd4c541b4ad40728777335165405b7`; pushed and verified on the remote.
- GitHub release `https://github.com/dmuhoro/EasyTutor/releases/tag/v1.18.0` is
  published, non-draft and non-prerelease.
- Observed before the docs change: green CI run `46298742225` on the tag SHA and
  production Vercel deployment `dpl_FQEUFjNzYzxzqpgCugZdXTKHtwc5` `READY` with HTTP `200`
  on `/`.
- Observed after the docs change: PR #111 merged at `03a44ca28d5ebf0eb333377cf2721aad51d955f0`;
  green `main` CI run `46445438455`; production deployment
  `dpl_2SWNsFDwWTNhFHE6W418KqfFsYMR` `READY` on that SHA with alias
  `easytutor-ten.vercel.app` and HTTP `200` on `/`. The tag remains on `7f21700`.
- Terminal verification: PR #112 merged at `e4e548a449b9bbe9599d98ffe245e6dae4bc7f0e`;
  green `main` CI run `46448632147`; production deployment
  `dpl_4yPp4uxCMYvSBWZrABYC7rqu8Fc8` `READY` on that SHA with alias
  `easytutor-ten.vercel.app` and HTTP `200` on `/`. Remote tag refs unchanged. No further
  docs PR is opened to bind this run, which would recurse without end.
- `v1.17.0` remains at tag object `96815a1f81825527392f2a912ef42e0afe78074d`, peeled
  `3940b4e1fc494d7d98b9bc9da0d81d923c15bb72`; it was not moved.
- Evidence: `docs/evidence/S101-v1.18.0-release-closeout.md`. STATUS, CHANGELOG,
  README and the pre-tag evidence file were updated in the same change.
- No product code, readiness promotion, APK rebuild, owner-gated product layer,
  secret or live credential was introduced by this layer.

## Layer 8 — owner-selected A: staged content generation · ENGINEERING DONE, PROMOTION BLOCKED

- The owner explicitly selected A and authorised sequential work through B, C and D.
- Spec first: `docs/adr/ADR-012-language-content-generation.md` records the pinned
  generator, derived IDs, authoritative validation, staging rule and owner gates.
- `scripts/content/german-card-seed.json` holds 120 self-authored concepts (40 per A1/A2/B1).
  `scripts/content/generate-language-cards.mjs` generated a 120-card candidate under
  `docs/evidence/` with pinned `gemma2:2b` digest, temperature 0 and bounded seeds.
- Reproducibility probe: unchanged pinned settings changed 13/120 challenges, so model text is
  explicitly not claimed byte-reproducible; only seed, IDs, validation and `--verify` are.
  The final snapshot is timestamped `2026-11-30T16:30:43.365Z`.
- Fail-closed proof: a single-token German output was rejected twice (primary and fallback
  seed) and no file was written; the seed concept was made multi-word instead of weakening
  the two-token minimum. Second run produced 120 unique cards with no fallback.
- `tests/domain/language/generatedCandidate.test.ts` uses the shipped `LanguagePackSchema`,
  four adversarial red controls and a staged-not-shipped source check. Removing the candidate
  produced exit 1; restoring it produced 7/7 green.
- No promotion: the drill still imports `de-a1-b1-workshop.json`; the candidate is
  `COMMUNITY` and marked `UNREVIEWED`. Daniel's accuracy review and a separate
  version/tag/release instruction remain owner gates.
- B/C/D are not started as code: no licence-cleared documents (B), no attached device (C),
  no authenticated live rail credential (D) was observed. Evidence:
  `docs/evidence/S101-A-language-content-staging.md`.
- Suite ratchet moved by measurement from 129 files / 690 tests to 130 files / 697 tests in
  `AGENTS.md`, `.github/workflows/ci.yml` and `README.md`. No threshold was lowered.

## Layer 9 — owner-selected B: RAG source import infrastructure · ENGINEERING CORRECTED, IMPORT BLOCKED

- Gate-safe infrastructure only; no document imported.
- `src/rag/documentProcessor.ts` — shared validation (API key, JWT, GitHub token, email,
  phone, card-like PII detection) and deterministic chunking
  (`chunk-{docId}-{sha256(index:content)}`, unique IDs including repeated paragraphs,
  sequential indices, overlap splitting). Rejections return pattern labels only; matched
  secret/PII material is never echoed.
- `scripts/rag/import-documents.mjs` — pure Node ESM import plan generator; reads `.txt`/`.md`
  from `docs/rag-sources/`, validates, chunks, emits JSON plan; requires `--license-confirmed`
  (fail-closed).
- `scripts/rag/governedImporter.ts` — routes the plan through the shipped `storeChunks`
  ingestion path (`lib/knowledge.ts` → `Database.governedWrite`) to `documents` +
  `document_chunks`; deterministic UUID document/chunk ids; `USER_PRIVATE` scope is enforced
  by `storeChunks`; import metadata lives in the JSONB `metadata` column. No invented schema
  columns (`source_status`, `chunk_id`, etc. do not exist in the committed schema).
- `tests/rag/documentImport.test.ts` — adversarial tests: secret/PII rejection without echo,
  deterministic unique chunk IDs including repeated paragraphs, real-schema column allowlist,
  UUID ids, USER_PRIVATE marking, owner/portal stamping, idempotent upsert, fail-closed on
  document and chunk write errors, all three portal types (`high_school`, `university`,
  `knowledge_explorer`).
- Observed red control: the final test file against base `78f0b06` exited 1 with 5 failed /
  20 passed (25 tests). Corrected tree passed 25/25.
- `docs/rag-sources/README.md` — intake rules: no documents without a written licence/rights
  basis, USER_PRIVATE default, governed boundary only, `--license-confirmed` required.
- `docs/evidence/S101-B-rag-import-staging.md` — corrected staging evidence and blocker
  documentation.

**Blocked on owner input:** `docs/rag-sources/` is intentionally empty; no licence-cleared
documents, no licence/rights basis and no named human reviewer have been supplied. No document
has been imported. No OFFICIAL or COMMUNITY claim is made. C and D were not started as code.

## Layer 9b — B: changed-content replacement semantics · IMPLEMENTED, REAL IMPORT STILL BLOCKED

- Spec first: `docs/adr/ADR-013-document-replacement-semantics.md` (**Proposed**), covering
  document identity (`source_dir|file name`), stale-id detection, the write-then-delete order,
  failure consequences, parent-row consistency, empty-document rejection, idempotency,
  ownership/portal/`USER_PRIVATE`, persisted chunk ids, and the non-atomic/concurrency limits.
- `scripts/rag/governedImporter.ts` — new explicit `replaceDocumentPlan`. Default
  `storeChunks` / `importDocumentPlan` upsert semantics are unchanged for paste and library
  callers. Replacement writes every new chunk through `storeChunks` first and only then reads
  and deletes the document's stale chunk ids. A new-write failure aborts before any delete; a
  stale-delete failure keeps new and undeleted stale chunks and throws. Empty replacement is
  rejected before any write.
- `src/infrastructure/database/index.ts` — `Database.governedDeleteDocumentChunks`: requires
  owner + portal + document id, refuses unscoped calls and a mismatched authenticated owner,
  de-duplicates and batches ids at most 100 per request. RLS `et_owner_delete` remains the
  backstop; no new migration was needed.
- `tests/rag/documentReplacement.test.ts` — 16 tests: default path unchanged, same-plan replay,
  shrink, same-length change, new-write failure with preserved old chunks and retry
  convergence, stale-delete failure, partial batch failure and retry, `[100, 20]` batching,
  empty replacement, unlicensed/non-private refusal, all three portals, repeated-paragraph
  unique ids, two-user/two-document isolation, unscoped refusal, absent-id no-op, and no
  content/secret/PII in errors.
- Red control (current `importDocumentPlan` path, temporary probe): 1 failed — expected 1 row,
  got 4 (3 stale + 1 new). Green: **16/16**.
- Real stack: `supabase db reset --no-seed` exit 0; `bash scripts/security/run_rls_matrix_local.sh`
  → `rows=251 pass=251 fail=0 blocked=0`, including new owner/cross-owner scoped-delete
  assertions for the exact filter shape the boundary issues. Negative control still reproduces
  the defect (`pass=73 fail=178` without hardening).
- Evidence: `docs/evidence/S101-B-rag-import-staging.md`.

**Still blocked on owner input:** no licence-cleared document, no written rights basis and no
named reviewer. No real import was performed and no `OFFICIAL`/`COMMUNITY` provenance is claimed.

Suite ratchet moved by measurement from 131 files / 722 tests to 132 files / 738 tests.
