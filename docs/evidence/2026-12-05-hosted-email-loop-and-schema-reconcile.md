# 2026-12-05 — Hosted authenticated email loop + schema reconciliation

Scope: prove the hosted email core loop (sign in → onboarding → setup wizard →
Home → reload persistence) end-to-end against the real hosted Supabase project,
and fix the defects that blocked it. No secret value, token or credential is
recorded here; only names, status codes and observed state.

## Environment

- Hosted project: `https://iypolnvuwgdxzxviyxqr.supabase.co` (production, region
  `ap-southeast-2`). CLI is authenticated and the project is linked.
- Web export served locally at `http://127.0.0.1:8088` by
  `node scripts/serve-dist-spa.mjs --serve`.
- Driver: Playwright (Chromium), 390×844, service workers blocked.
- Dedicated confirmed test user (UID prefix `5767c7e4`), credentials only in a
  mode-600 file outside the repo.

## Defect 1 — explicit `false` onboarding flag became `true` (onboarding bypass)

`lib/normalize.ts` set `onboarding_complete: isBoolean(raw.onboarding_complete)`.
`isBoolean` returns `true` for any boolean, so an explicit `false` from the
database became `true`. A fresh profile (`onboarding_complete: false`,
`learning_mode: null`) therefore skipped `/onboarding` and landed on Home.

Red proof (before fix), `tests/lib/normalize.test.ts`:

```
FAIL > preserves an explicit false onboarding flag (fail closed)
AssertionError: expected true to be false
```

Fix: compare literally — `onboarding_complete: raw.onboarding_complete === true`
and `is_beta_user: raw.is_beta_user === true` (fail closed for missing/null/
non-boolean). Test now green. The hosted loop (below) confirms the app gates on
`/onboarding` for a `false` profile and proceeds only after the wizard writes
`onboarding_complete: true`.

## Defect 2 — hosted `portal_type` columns were missing (PostgREST 42703)

The governed read/write layer filters/stamps `portal_type`, but on hosted
`user_progress`, `quiz_sessions` and `cached_roadmaps` returned:

```
400 column user_progress.portal_type does not exist
400 column quiz_sessions.portal_type does not exist
400 column cached_roadmaps.portal_type does not exist
```

Root cause: `20260509_unique_constraints.sql` used `CREATE TABLE IF NOT EXISTS`
plus a partial `ALTER`. On a database where the tables already existed, the
`portal_type` column was never added even though the migration was recorded as
applied.

Fix: additive, idempotent, transactional migration
`supabase/migrations/20261205_portal_type_reconcile.sql`. It adds `portal_type`
where missing, backfills existing rows from each profile's stored mode
(`university → university`, `self_directed → knowledge_explorer`, else
`high_school`), then sets a `NOT NULL` default. Applied with human consent
(`supabase db push --linked --yes`); dry-run first confirmed only this file.

Post-apply probe (read `select=portal_type` with the test user's token):

```
user_progress      200
quiz_sessions      200
cached_roadmaps    200
```

## Defect 3 — quiz history embed depended on a drifted relationship

`progressStore.syncFromCloud` selected `topics(title)` inside the quiz-history
read. On hosted the FK from `quiz_sessions.topic_id` still points at the old
`legacy_topics` table (left behind by the `20260403` rename), so PostgREST
rejected the embed:

```
400 PGRST200 Could not find a relationship between 'quiz_sessions' and 'topics'
hint: Perhaps you meant 'legacy_topics'
```

A display-title join must never break progress sync. The read now retries the
bare columns (`score, total, date, topic_id`) when the error is a missing
relationship (`/relationship|PGRST200/`), logs
`quiz_sessions_topic_embed_unavailable`, and falls back to the topic id.
Fail-first test `tests/flows/progress.flow.test.ts > retries quiz history
without the topic embed when the relationship is drifted` fails without the
fallback and passes with it.

## Core-loop proof (Playwright, observed)

Sign in → `/onboarding` → setup wizard steps 1–7 → `Setup complete!` →
`Start Learning` → `/` (Home) → reload → `/` (persisted).

- `[PROFILE] Sync success` on each load.
- Governed REST: `profiles` select/upsert, `user_progress` select,
  `cached_roadmaps` select all `200`.
- `quiz_sessions`: embed attempt `400` (documented drift) then bare read `200`
  (recovered).
- No page errors; no `SYNC FAILED`, `GOVERNANCE ERROR`,
  `portal_type does not exist`, or `42703`.

Screenshots (`docs/evidence/img/`):

```
2026-12-05-loop-01-login.png
2026-12-05-loop-02-onboarding.png
2026-12-05-loop-03-goal.png
2026-12-05-loop-04-review.png
2026-12-05-loop-05-done.png
2026-12-05-loop-06-home.png
2026-12-05-loop-07-home-reload.png
```

## Green gate (local, this change)

- `npm run typecheck` — 0 errors
- `npm run lint` — 0 errors / 0 warnings
- `npm test` — **143 files / 784 tests passed**
- `node scripts/architecture/validate_boundaries.js` — `[AUDIT PASSED]`
- `node scripts/qa/qa_runner.js` — SUCCESS (governance, architecture, flows)
- `npm run build` — exported `dist` with the fixes

## AI / model status

- Hosted `ai-proxy` secret `GROQ_API_KEY` present by name (updated 2026-11-22;
  `supabase secrets list` returns only a hash, never the value). Functional
  Groq proof requires an allowed origin / deployment, so it is not claimed here.
- Local models available and smoke-tested (per the local-machine constraint):
  `qwen3:4b` responds; `nomic-embed-text` returns 768-dim embeddings.

## Post-push CI entry-budget regression (fixed)

The first CI run on `da2e8e6` (`47518937618`) failed the build job's web entry
budget: `450,109 B` gzip against `450,000 B` (raw `1,701,100 B`, 42 route
chunks). The RLS matrix and real-stack jobs were green. The budget was **not**
raised.

Root cause: `components/ui/Toast.tsx` and `components/ui/Skeleton.tsx` are
rendered by the boot shell and were the only entry-path importers of `cn()`,
which pulls `tailwind-merge` (≈103 KB source) and `clsx` into the entry chunk.
`tailwind-merge` was otherwise used only by lazy route screens.

Fix: both components compose their class strings directly. Neither merges
conflicting utilities (Toast variants add border/background colours; no caller
passes `className` to `Skeleton`), so the merged output is unchanged for every
current call site.

Measured after the fix: entry `439,914 B` gzip / `1,671,184 B` raw, 42 route
chunks — `−9,143 B` gzip and `−30,304 B` raw. `tailwind-merge`/`clsx` now load
only inside lazy chunks. Local gate on the fix: typecheck 0, lint 0/0, 143
files / 784 tests, both secret guards green.

## Open blockers (owner: Daniel unless noted)

1. **Canonical `subjects` / `topics` are empty on hosted.** `legacy_topics`
   holds 13 rows; the `20260403` rename created empty canonical tables and left
   the data in `legacy_*`. Until canonical reference data is seeded (a product
   data decision, not guessed here), topic-id resolution and quiz-session
   writes cannot succeed on hosted. The quiz *read* recovers via the fallback
   above; quiz *writes* remain blocked.
2. **`quiz_sessions.topic_id` FK still references `legacy_topics`.** Repoint to
   the canonical `topics` table once (2) is decided; tables are empty so the
   repoint is data-safe.
3. **`user_topic_progress` is absent on hosted** but declared portal-scoped in
   `tableGovernance.ts`; unused by app code today, so no live impact.
4. **Android device offline** (`adb devices` empty). Native blank-screen (the
   `cssInterop` interop fix) and on-device Google OAuth consent cannot be
   verified until it reconnects; the installed APK predates these changes.
5. **Groq functional proof / Google OAuth post-auth capture** blocked on (4)
   plus an interactive Google account.

## Release binding (2026-12-05)

- `v1.19.1` annotated tag object `179e0d1`, peeled to product commit `5b161c8`.
- `git ls-remote` verified `refs/tags/v1.19.1` = `179e0d1` and
  `refs/tags/v1.19.1^{}` = `5b161c8`; `v1.19.0` still `88500c9` → `e074a8c`.
- CI run `47521571851` green on `5b161c8`: build (entry budget PASS), RLS matrix
  (251 assertions), real-stack e2e.
- GitHub release `v1.19.1` published, `isDraft=false`, `isPrerelease=false`.
- The first `v1.19.1` tag on `da2e8e6` was deleted before any release existed
  because that SHA failed the entry budget; the re-cut tag points at green code.
