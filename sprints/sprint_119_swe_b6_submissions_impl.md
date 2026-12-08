# Sprint 119 — B6 implementation: `project_submissions` + RLS + governed route + UI

**Status:** implemented 2026-12-08 from spec `sprints/sprint_118_swe_b6_submissions.md` (no spec change).
**Backlog ref:** `docs/programmes/easytutor-recovery-backlog.md:18` (B6, depends B1), `:44` (acceptance).
**Decisions taken on the spec's open point:** `portalScoped: false` — a submission is one
learner artifact, not partitioned by portal, so there is no `portal_type` column and the
governed layer skips the portal predicate (same shape as `practice_sessions` /
`subject_mastery`). No new portal, no seed rows.

## 1. Migration: `supabase/migrations/20261209_project_submissions.sql`

Additive + idempotent (CREATE TABLE IF NOT EXISTS, policy drop-and-recreate,
post-condition checks raising on RLS-not-forced or wrong policy count). Class
**user**: owner `user_id` REFERENCES `auth.users(id)` CASCADE; `topic_id` UUID
NOT NULL REFERENCES `public.topics(id)` CASCADE (topics spine is UUID —
spec's FK condition holds); `title` 1–200 chars; `artifact_url` / `reflection`
nullable; `status` CHECK `draft|submitted|reviewed` DEFAULT `draft`; `score`
nullable 0–100; `created_at`/`updated_at` defaults (service stamps
`updated_at` on write; no trigger precedent in the repo). Natural key
`UNIQUE (user_id, topic_id, title)` so writes upsert idempotently.
RLS: 4 `et_project_submissions_owner_*` policies (select/insert/update/delete
for `authenticated`, `(select auth.uid()) = user_id` with WITH CHECK on writes
so re-homing is refused), `ENABLE + FORCE`, `REVOKE ALL` from `anon`/`public`,
`GRANT` CRUD to `authenticated` only.

## 2. Governed route (facade only)

- `src/infrastructure/database/tableGovernance.ts`: `project_submissions:
  { ownerColumn: 'user_id', portalScoped: false }` (non-portal user section).
- `lib/projectSubmissions.ts` (new): `listProjectSubmissions(userId)` via
  `governedQuery` (owner-filtered, newest-first, 100 cap, fail-closed parse);
  `submitProject({userId, topicId, title, artifactUrl?, reflection?})` via
  `governedWrite(..., 'upsert', {user_id, topic_id, title})` — idempotent on
  the natural key. Input validated before any DB touch (owner, topic, title
  1–200, reflection-or-artifact required); every failure throws a visible
  reason, nothing is silently dropped. No Supabase import, no `.from()`.
- Lockstep holds: `tests/infrastructure/tableGovernance.test.ts` loops the
  whole map (12/12 green) — the new entry is covered generically.

## 3. RLS matrix wiring (local proof path; CI executes it)

- `scripts/security/fixtures/rls_fixture.sql`: structural CREATE TABLE
  mirroring the migration (no policies/grants — fixture rule).
- `scripts/security/run_rls_matrix_local.sh`: applies `20261209` **twice**
  after the hardening migration (idempotency proof). Deliberately NOT applied
  in the `RLS_PROOF_UNHARDENED=1` branch, so the new table keeps its red
  control: fixture table with no RLS + baseline full grants ⇒ cross-owner
  reads and anon writes succeed ⇒ harness FAILs (exit ≠ 0), proving detection.
- `scripts/security/rls_matrix_rest.mjs`: SPEC entry
  `{ table: 'project_submissions', kind: 'user', owner: 'user_id',
  needsTopic: true, conflict: 'user_id,topic_id,title',
  seed: title+reflection, patch: { reflection } }` ⇒ owner insert/select,
  cross-owner select/update/delete denial, re-home refusal, anon select/insert
  denial, per-table cleanup.

## 4. UI surface (portfolio readable from governed data)

- `components/ProjectSubmissions.tsx` (new): portfolio evidence list (title +
  provenance `topic_id • status • score` + reflection excerpt) plus a submit
  form (topic, title, reflection, artifact link). Reads/writes only through
  `lib/projectSubmissions.ts`. Unauthenticated and error states render visible
  messages, never an empty list. All copy via `t()` keys (12 new keys in
  en/fr/sw); i18n gate passes.
- `screens/tabs/progress.tsx`: renders `<ProjectSubmissions userId={user?.id
  ?? null} />` between roadmaps and wrong-answers sections. Boundary validator:
  0 violations (screens/components may enter only via the facade).

## 5. Tests

- `tests/flows/projectSubmissions.flow.test.ts` (new, 6 tests): submit→readback
  through the mocked facade asserting table, owner, upsert action and the
  natural-key conflict target; input-validation fail-closed (4 cases, facade
  untouched); unauthenticated fail-closed on both paths; read-error and
  write-error visible reasons; negative control asserting the service source
  contains the facade import and no Supabase import / raw `.from()`.
- Neighbors re-run green: `tableGovernance` (12), `database.governance` (5),
  `b8.facadeMigration` (7).

## 6. Acceptance (backlog :44)

| # | criterion | proof |
|---|---|---|
| A1 | migration applied, additive + 2× idempotent | migration + fixture + runner edit; local matrix run is CI-executed (no docker on this host — recorded gap) |
| A2 | owner allow / cross-owner deny / anon deny + red-before-green | SPEC entry; hardened run green in CI; unhardened run fails by construction (§3) |
| A3 | governance lockstep + boundaries 0 | `tableGovernance` 12/12, `validate_boundaries.js` 0 violations |
| A4 | UI lists + creates through facade only; unauthenticated fail-closed | flow test 6/6 + `ProjectSubmissions` on `/progress` |
| A5 | portfolio readable from governed data | evidence list with provenance per row |
| A6 | full green gate | typecheck 0, lint 0 errors, 165 files / 885 tests, QA SUCCESS, export clean |

## 7. Non-goals (unchanged)

No new portal, no seed rows, no hosted writes, no `.env` reads, no reviewer
scoring UI (`score` stays NULL until a review path exists).
