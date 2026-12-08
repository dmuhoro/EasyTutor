# Evidence — web verification of v1.20.0 automotive path, quiz persistence, local ingestion

**Date:** 2026-12-07
**Tree under test:** `a2de001` + the verification work in this change
**Suite:** `tests/e2e/automotiveFlow.demo.spec.ts` (dev-only Playwright tooling, not part of `npm test`)

## Purpose

Prove in a **real browser**, against a **real database**, the three capabilities
v1.20.0 claims:

1. the automotive path navigates school → unit → module and carries a real canonical `topicId`;
2. a completed quiz **persists** against that topic (`quiz_sessions`, `user_progress`);
3. a local PDF is extracted **in the browser** and stored as `USER_PRIVATE` chunks,
   with no Storage upload.

## Environment (what is real, what is stubbed)

| Layer | Real or stub | Note |
| --- | --- | --- |
| Exported web app (`dist/`) | real | built by `npm run build`, served at `127.0.0.1:3002`, 390×736 |
| Auth (GoTrue) | real | sign-up creates a real `auth.users` row and session |
| PostgREST + RLS | real | local stack `127.0.0.1:54331` / db `:54322`, app user JWT |
| Automotive screens | real | school list, DRAFT badge, unit row, topic picker, roadmap, quiz |
| PDF extraction (pdf.js) | real | fixture `tests/e2e/fixtures/cooling-system.pdf` |
| `ai-proxy` edge function | **stub at the HTTP boundary** | no provider key is deployed locally; deterministic roadmap/quiz/explanation payloads, real parsing + provenance gate still run |

**Harness honesty.** The product `isValidSupabaseUrl` guard (https only) was **not**
changed. Because the local stack is plain HTTP, the spec rewrites *only the
embedded URL scheme* in the delivered JS bundle and routes those requests to the
local HTTP stack. The `ai-proxy` stub answers the app→proxy HTTP response; this is
**not** a claim that Groq or any hosted provider was called. No key, JWT or
token-bearing URL is printed or persisted.

## Results (all observed, 9/9 demo tests green)

- `npx playwright test -c playwright.demo.config.js` → **9 passed** (4 automotive + 5 core-loop).
- **Sign-up:** `POST /auth/v1/signup` → `200`, real `user.id` returned.
- **Navigation:** `/university` shows `School of Automotive Engineering`; school details shows
  `DRAFT · NOT OFFICIAL — NEEDS REVIEW`; `Engine` row → `/university/UNI-AUTO-ENGINE/topics`;
  `Cooling Systems` → `/university/UNI-AUTO-ENGINE/roadmap?topicId=<uuid>`.
- **topicId:** the roadmap URL carried `ad4352bb-22ed-4f9c-8fae-1d27cf21a158`, a UUID, matching
  the deterministic id the seed migration writes for `UNI-AUTO-ENGINE|Cooling Systems`.
- **Quiz persistence:** after completing 15 questions,
  `quiz_sessions` held a row with `score=15`, `total=15`, `subject_id='UNI-AUTO-ENGINE'`,
  `topic_id=<the URL topicId>`, `ai_generated=false`; the generated-question cache rows
  (`ai_generated=true`) were also present. `user_progress` held a row for the same
  `topic_id`/`subject_id` with `attempts ≥ 1`. Rows were read back with the service role and
  filtered by the test's own `user_id`.
- **Local ingestion:** selecting the PDF filled the title with `cooling-system` and the text
  pane with the file's own text (`…radiator transfers heat…`, `…thermostat regulates coolant flow…`).
  After Import, `document_chunks` held rows with `curriculum_scope='USER_PRIVATE'`,
  `taxonomy_scope='hs-physics'` for the test user. No object was written to Storage.
- **Cleanup:** the spec deletes its own `quiz_sessions` / `user_progress` /
  `document_chunks` / `documents` rows and the auth user, so repeated runs stay hermetic.

## Two real defects the browser found (fixed in this change)

1. **`screens/tabs/library.tsx` — web file picker never opened.** The picker created a
   **detached** `<input type="file">` and called `.click()`. A detached input does not surface
   the file chooser in the browser, so "Upload a local file" was a silent no-op on web while the
   README already promised on-device web import. Fixed by appending a hidden input to the
   document and disposing it on change/cancel.
2. **`components/Sheet.tsx` — sheet controls were unclickable.** The sheet panel had no
   `z-index`, so the `z-40` backdrop painted above it and swallowed every tap (including the
   Import controls). Fixed with `zIndex: 50` on the panel. Regression proof:
   `tests/components/sheetStacking.test.tsx` asserts panel `z-index > backdrop z-index`; the
   test was observed **failing** with the `zIndex: 50` line removed and passing with it restored.

## Gate re-run on the fixed tree

- `npm run typecheck` → 0 errors
- `npm run lint` → 0 errors / 153 warnings (all warn-level `no-explicit-any` backlog)
- `npm test` → **154 files / 825 tests passing**
- `node scripts/architecture/validate_boundaries.js` → 0 violations
- `npm run check:ai-boundary` → PASS · `npm run check:i18n` → PASS · `npm run lint:cycles` → 0 errors
- `node scripts/qa/qa_runner.js` → All systems verified
- `npm run build` → export PASS · `npm run perf:budget` → 441,262 / 450,000 B gzip
- `npm run guard:secrets` → PASS (shipped source + bundle + tooling)

## Hosted database state (correction to earlier docs)

`supabase migration list --remote` against production project `easytutor`
(`iypolnvuwgdxzxviyxqr`) shows **both** `20261206` and `20261207` already applied
(remote timestamps present). CHANGELOG/STATUS/evidence previously said these were
"not yet applied to hosted"; that was **stale**. This session pushed no migration —
it only observed the remote state.

## Still blocked (unchanged, not claimed)

- **Hosted quiz-write proof:** needs a production test user; no credentials were supplied.
  The local proof above is real-database, not hosted.
- **On-device verification:** no Android device attached; no emulator/system image installed.
- **Groq functional proof:** needs an allowed origin/deployment; hybrid runs local-only.
- **Corpus/licensing review** remains a precondition before any external material is ingested.
