# Sprint 105 — Hosted email loop + portal/schema reconciliation

**Date:** 2026-12-05
**Status:** DONE (hosted email core loop proven); open data/device blockers named.

## Goal

Prove the hosted email core loop end-to-end (sign in → onboarding → setup
wizard → Home → reload) against the real production Supabase project, and fix
the defects that blocked it — without printing or committing any secret.

## What shipped

1. **Onboarding gate fixed** (`lib/normalize.ts`). Returning the boolean type
   predicate turned an explicit `false` into `true`, so fresh learners skipped
   `/onboarding`. Now `=== true`, fail closed. Fail-first test added.
2. **Hosted `portal_type` reconciled**
   (`supabase/migrations/20261205_portal_type_reconcile.sql`). Adds the missing
   column to `user_progress`, `quiz_sessions`, `cached_roadmaps`, backfills from
   each profile's mode, sets the `NOT NULL` default. Applied to production with
   explicit consent.
3. **Quiz history made resilient** (`store/progressStore.ts`). A `topics(title)`
   embed that hits drifted FK metadata (`PGRST200`) now retries bare columns and
   falls back to the topic id instead of dropping history. Fail-first flow test.

## Verification

- Hosted loop PASS with screenshots under `docs/evidence/img/2026-12-05-loop-*`.
- `[PROFILE] Sync success`; governed reads `profiles`/`user_progress`/
  `cached_roadmaps` = `200`; no page errors; no `02703`/portal errors.
- Gate: typecheck 0, lint 0/0, 143 files / 784 tests, boundaries 0, QA all
  systems, web export.
- Local AI: `qwen3:4b` responds; `nomic-embed-text` 768-dim. Hosted
  `GROQ_API_KEY` present by name.

## Evidence

`docs/evidence/2026-12-05-hosted-email-loop-and-schema-reconcile.md`

## Open (owner: Daniel)

- Canonical `subjects`/`topics` empty on hosted (data in `legacy_topics`) →
  topic resolution / quiz writes blocked until reference data is seeded.
- `quiz_sessions.topic_id` FK points at `legacy_topics`; repoint after seeding.
- `user_topic_progress` absent on hosted (unused by app code).
- Android device offline → native blank-screen interop and on-device Google
  OAuth unverified; installed APK predates these changes.
