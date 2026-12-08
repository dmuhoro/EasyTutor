# Sprint 118 — B6 spec: `project_submissions` + RLS + UI (SPEC ONLY, no implementation)

**Status:** spec written 2026-12-08 from research (prior result 1). **Do NOT implement** in this sprint.
**Backlog ref:** `docs/programmes/easytutor-recovery-backlog.md:18` (B6 "Missing, new slice", depends B1),
`:31` (genuinely new; only evidence dimensions + placeholder doc), `:44` (acceptance).
**Audit ref:** `docs/audits/easytutor-2027-readiness-audit.md:42` (no component/screen/table/RLS),
`:54–65` (new `project_submissions` governed table + RLS + UI, medium complexity, new
project_submission RLS test). Layers sequential per Constitution Article VII; docs per Article VI.

## 1. Table shape

**Migration:** `supabase/migrations/20261209_project_submissions.sql` (sorts after `20261208`; no
`20261209*` file exists at spec time).

**Style precedent:** `supabase/migrations/20261104_rls_hardening.sql` — additive + idempotent,
`to_regclass` guards, `et_` policy prefix, forced RLS, grant revocation, `WITH CHECK` anti-rehome,
post-condition fail-closed checks. Classes: user / append-only / public_ref / auth_ref / corpus.
`project_submissions` is class **user** (owner read/write).

**Columns (proposed):**

| column | type | notes |
|---|---|---|
| `id` | `uuid` PK default `gen_random_uuid()` | surrogate key |
| `user_id` | `uuid` NOT NULL REFERENCES `auth.users(id)` | owner column; `TABLE_GOVERNANCE` owner key |
| `topic_id` | `text`/`uuid` NOT NULL | link into canonical `topics` (B1-verified spine); FK only if type matches `topics.id` |
| `title` | `text` NOT NULL | submission title, input-validated |
| `artifact_url` | `text` NULL | optional link to learner artifact |
| `reflection` | `text` NULL | learner write-up; feeds portfolio "application+transfer" dimension |
| `status` | `text` NOT NULL DEFAULT `'draft'` | `draft` \| `submitted` \| `reviewed`; CHECK constraint |
| `score` | `numeric` NULL | reviewer/derived score; NULL until reviewed |
| `portal_type` | `text` NULL (**only if** portalScoped=true — see §3) | `high_school` \| `university` \| `knowledge_explorer` |
| `created_at` / `updated_at` | `timestamptz` defaults | `updated_at` bump trigger |

**Natural key + idempotency:** `UNIQUE (user_id, topic_id, title)`; writes use
`INSERT … ON CONFLICT (user_id, topic_id, title) DO UPDATE` (recordProgress
`lib/progress.ts` read-then-insert/upsert on `user_id+topic_id` conflict pattern).
Re-running the migration twice must be a no-op (harness applies each migration twice).

**Placeholder grounding:** `docs/architecture/PROJECT_BASED_LEARNING.md` is a 3-line placeholder;
`LEARNING_EVIDENCE_AND_MASTERY.md:4` dimensions recall…retention, weighted mastery,
application+transfer for mastered; `LEARNING_EVIDENCE_MODEL.md:3` portfolio is one assessment
method with provenance/weights. `project_submissions` rows are portfolio evidence rows carrying
provenance (`user_id`, `topic_id`, `portal_type` if scoped) — the "portfolio readable from
governed data" half of B6 acceptance.

## 2. RLS policies + matrix assertion plan

**Policies** (all `et_`-prefixed, `FOR ALL`/`FOR SELECT` split per hardening precedent, `USING`
+ `WITH CHECK` both `auth.uid() = user_id` so re-home is refused):

- `et_project_submissions_owner_rw` — authenticated owner full row access
  (`USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)`).
- No cross-owner policy: any `user_id <> auth.uid()` row is invisible/unwritable.
- No anon policy: `anon` role gets zero grants (`REVOKE ALL`, no GRANT), every anon call refused.
- Force RLS: `ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY; FORCE ROW LEVEL
  SECURITY;` + post-condition fail-closed check raising if RLS not forced.

**Matrix harness plan** (`scripts/security/rls_matrix_rest.mjs` + `run_rls_matrix_local.sh` /
`run_rls_matrix_staging.sh`; taxonomy `docs/security/RLS_MATRIX.md`: 34 tables, 73/251 unhardened
vs 251/251 hardened):

- New SPEC entry: `{ table: 'project_submissions', kind: 'user', owner: 'user_id' }`.
- Per-table assertions (user-kind): insert-own → 2xx; select-own → 1 row; select-other →
  denied/0 rows; re-home update → denied; update-other → denied + unchanged; delete-other →
  denied + remains; anon insert/select → denied. Harness seeds users A/B + topic, owner-signed
  HS256 JWTs, docker postgres16 + PostgREST, migration applied twice for idempotency.
- `tests/infrastructure/tableGovernance.test.ts` lockstep: migration owner array must agree with
  `TABLE_GOVERNANCE` entry (read/write stamping, portal scoping, profiles portal exemption).

## 3. Governed write route (facade only)

Per Constitution Article III + ADR-006: **only** `lib/governedIntelligence.ts`
(`governedQuery`/`governedWrite` with resolved portal via `portalFromMode(getActiveLearningMode)`),
never a magic string, never a direct Supabase call from UI. Only the facade and
`src/infrastructure/database/` internals may import `governedQueries`/`governedWrites`/
`taxonomyGuards`.

- Register in `src/infrastructure/database/tableGovernance.ts` `TABLE_GOVERNANCE`:
  `project_submissions: { ownerColumn: 'user_id', portalScoped: <decision> }`.
  **Open decision for implementer:** `portalScoped: true` ⇒ add `portal_type` column and require
  active portal on write (portals `high_school` / `university` / `knowledge_explorer`, no new
  portal); `false` ⇒ no `portal_type` column, no portal filter (governed layer skips portal
  predicate for unscoped tables). Match `governedWrites.ts` stamping (`ownerColumn`+`portal_type`,
  unknown-owner fail-closed, update owner+portal scoped) and `governedQueries.ts`
  (`buildPortalScopedQuery` unknown-table-with-userId fail-closed, owner eq filter, portal_type
  only if portalScoped).
- Write path: `governedWrite('project_submissions', …)` insert/upsert on the natural key;
  fail-closed on read error, never silent drop (Article II; `lib/progress.ts` pattern).
- Read path: `Database.governedQuery` / `governedQuery` with `userId` + `portalType`
  (`lib/library.ts` `listPrivateDocuments`/`importPrivateNotes` pattern), input validation
  fail-closed.
- Red-control style: `tests/flows/b8.facadeMigration.test.ts` — mock facade, chainable
  queryBuilder, assert insert/upsert conflict targets and unauthenticated fail-closed to
  `[]`/no-write.

## 4. UI surface plan (portfolio readable from governed data)

- New screen/section (name TBD at implementation): learner's own submissions list + submit form
  (`topic` picker → `title` + `reflection` + optional `artifact_url`), reading **only** through
  `governedQuery` (owner + portal scoped), writing **only** through `governedWrite`.
- Portfolio hook: submissions surface under the evidence/portfolio view as application+transfer
  evidence rows (dimensions per `LEARNING_EVIDENCE_AND_MASTERY.md:4`), each row showing
  provenance (`topic_id`, `status`, `score`, `portal_type` if scoped).
- No direct `.from('project_submissions')` in render/store layers (boundary validator must stay 0).

## 5. Evidence plan (Article VI)

- Implementation sprint under `sprints/` + evidence under `docs/evidence/` (local matrix run logs:
  `run_rls_matrix_local.sh` output showing the new SPEC entry green; staging run when creds allow).
- Update `STATUS.md` + `CHANGELOG.md`.
- Never read `.env` contents (`test -f` / `grep -c` only).

## 6. Acceptance (backlog B6 verbatim + operationalised)

Backlog `:44`: **governed table + RLS matrix assertions (owner/cross-owner) + UI surfacing
submissions; portfolio readable from governed data.**

| # | criterion | proof |
|---|---|---|
| A1 | `20261209_project_submissions.sql` applied, additive + idempotent (2× apply clean) | migration log |
| A2 | Owner read/write works; cross-owner refused (0 rows / denied); anon refused | RLS matrix new SPEC entry green local (+ staging when creds allow) |
| A3 | `TABLE_GOVERNANCE` lockstep test green; boundary validator 0 violations | vitest + `validate_boundaries.js` |
| A4 | UI lists + creates submissions through facade only; unauthenticated fail-closed | screen/flow test per `b8.facadeMigration` pattern |
| A5 | Portfolio view reads submissions as governed evidence rows | UI proof (test or reviewed screenshot path) |
| A6 | Full green gate: typecheck 0, lint 0, tests, boundary, QA runner, web export | gate log |

## 7. Explicit non-goals

No implementation in this sprint (spec only). No new portal. No seed rows. No `.env` reads.
No changes to stable governance/RLS precedent files beyond what the implementation sprint names.
