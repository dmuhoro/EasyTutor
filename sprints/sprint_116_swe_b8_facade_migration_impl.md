# Sprint 116 — SWE B8 facade migration (IMPLEMENTATION)

Implements the spec in `sprints/sprint_115_swe_b8_facade_migration.md`
(spec-only, no code). B8 backlog ref: `docs/programmes/easytutor-recovery-backlog.md:46`.

## Change

Migrated exactly the 6 spec-named legacy `.from()` sites to the governed
facade (`lib/governedIntelligence.ts` → `governedQuery`/`governedWrite`,
portal via `portalFromMode(getActiveLearningMode() ?? 'high_school')`):

- `lib/progress.ts` (3 sites): read via `governedQuery('user_progress','*',userId)`;
  insert via `governedWrite(…, 'insert')`; update via read-then-**upsert** on the
  `(user_id, topic_id)` conflict (NOT the spec's first-choice `update` +
  `matchFields {id}` — see D1). `getSupabaseClient` import dropped.
- `lib/quizProvider.ts` (2 sites): cache read via
  `governedQuery('quiz_sessions','*',ownerId)`; persist via a single
  `governedWrite(…, rows, 'insert')`. `fetchCachedFromDB(topicId, userId?)`
  resolves the session user when no `userId` is threaded and fails closed to
  `[]` unauthenticated (see D2).
- `lib/api.ts` (1 site): roadmap persist via
  `governedWrite('cached_roadmaps', user.id, {…}, 'upsert', {user_id, topic_id})`,
  preserving the `onConflict: 'user_id,topic_id'` behaviour through
  `matchFields`. Persist-gating (`userId && subjectId && topicId`,
  `provider !== 'cache'`) byte-identical.

## Decisions (both flagged as open points in the spec)

- **D1 (§1.3):** governed `update` scopes by owner+portal and ignores
  `matchFields` (`governedWrites.ts:80-101`) — using it here would rewrite
  every topic row for the learner. Took the spec's recorded fallback
  (read-then-upsert) instead of widening the facade.
- **D2 (§2.1):** `userId` source = optional caller param, else
  `getAuthenticatedUser()` inside, failing closed to `[]`. Either was
  acceptable per the spec; owner filter always applies.

## What did NOT change

`lib/governedIntelligence.ts`, `src/infrastructure/database/*`, validator
rules, AI reliability path, quiz grounding, mastery math, German-track
constraints, other files' legacy `.from()` sites (other backlog items).

## Verification

- New `tests/flows/b8.facadeMigration.test.ts` (7 tests): RED before
  (5/7 fail on stashed pre-B8 code), GREEN after (7/7).
- `tests/flows/progress.system.test.ts` seeds gained
  `portal_type: 'high_school'` (governed reads filter portal by design).
- `npm run typecheck` 0 errors · `npm run lint` 0 errors (152 pre-existing
  warnings) · `validate_boundaries.js` 0 violations · touched + neighboring
  suites all green (see `docs/evidence/2026-12-08-swe-b8.md`).
