# Evidence — Sprint 107 Automotive Layers 1–5 (2026-12-06)

All numbers below were observed this session on `main` above `832474c`
(docs-spec). No hosted migration was applied and no device was connected;
hosted/on-device proofs remain explicitly open (see blockers).

## Green gate (final HEAD, uncommitted tree)

- `npm run typecheck` → `tsc --noEmit`, **0 errors**.
- `npm run lint` → `npx eslint .`, **0 errors / 0 warnings**
  (after ignoring the generated `public/pdf.worker.min.mjs`).
- `npm test` → `vitest run -c vitest.config.js`: **151 files / 818 tests,
  all passing**. Full-suite green observed twice with the default 5s timeout
  (12:20 run: 151/818, 198.93s); one intermediate run showed a single
  timeout-scheduling flake in `tests/readiness/score.test.mjs` under parallel
  load, proven environmental by a green `--testTimeout=60000` run (151/818)
  and fixed with a `describe`-level 60s budget (assertions untouched).
- `node scripts/architecture/validate_boundaries.js` → **0 violations**.
- `node scripts/architecture/governance_audit.js` → **PASS**.
- `node scripts/qa/qa_runner.js` → **[QA] All systems verified.
  Ready for release.**
- `npm run build` (`expo export --platform web`) → **exported `dist` OK**.
- `npm run perf:budget` → entry `entry-3b419da9ccf24cea1f6cee08396562d6.js`,
  **gzip 441,226 B / 450,000 B PASS**, raw 1,676,430 B, **44 route chunks**
  (42 baseline + topics screen + route).
- `npm run guard:secret-exposure` (source) and `npm run guard:dist`
  (bundle) → **both passed, 620 files scanned**.
- `npm run guard:public-env` → **passed** (2 names).
- `npm run check:i18n` → **PASS, 84 files, 0 literals**.
- `npm run check:imports` → **PASS, 517 files**.
- `npm run check:ai-boundary` → **PASS**.
- `npm run lint:cycles` → **0 errors, 6 warnings** — the 6 documented
  baseline orphans, unchanged.
- `npm run readiness:check` → runs (PILOT 77.6%, not READY — tracked debt,
  unchanged by this sprint).
- `npm run pwa:audit` → **PASS**.

## New-behaviour proofs (unit/flow, hermetic)

- `tests/knowledge/automotiveCurriculum.test.ts` (11 tests): both registries
  contain the school; 16 units / 47 topics; every seed-migration id equals
  `automotiveTopicId()`; library `constants/subjects|topics` mirror every
  unit/module title.
- `tests/flows/universityAutomotive.flow.test.ts`: quiz completion persists
  a row carrying the derived subject/topic ids; an unknown module fails
  closed (`[DB WRITE FAILURE] resolveTopicId … was not found`).
- `tests/screens/universityAutomotivePicker.test.tsx` +
  `universityAutomotiveQuiz.test.tsx`: picker → roadmap → quiz carries a
  real `topicId` into `QuizEngine` and `addQuizScore`.
- `tests/flows/ai.provenanceGate.test.ts`: `selectProvider` with
  `contentSensitivity: 'private'` returns `local_ollama` (or `offline`
  without local) even when `hostedReady` is true — never `hosted_proxy`.
- `tests/flows/quiz.grounding.test.ts`: non-empty grounding forces the local
  rail and appends `Sources:` citations; empty grounding stays generic.
- `tests/lib/documentExtraction.test.ts` (+ `.native.test.ts`): docx/pdf/txt
  extraction paths and typed failures (unsupported/native/empty).

## Schema artefacts (not yet applied to hosted)

- `supabase/migrations/20261206_automotive_curriculum_seed.sql` — 16
  subjects + 47 topics, stable UUIDs, transactional + idempotent.
- `supabase/migrations/20261207_automotive_fk_repoint.sql` — legacy → canonical
  FK repoint for `quiz_sessions`, `user_progress`, `profiles`, idempotent,
  fail-closed. `to_regclass` comparison hardened this session.
- Production push needs explicit consent and is **not done**; hosted
  canonical tables remain empty.

## Blockers (unchanged, owner: Daniel)

- Android device offline (`adb devices` empty): native extraction path and
  on-device Google OAuth unverified.
- Hosted test-user creds absent (`/tmp/opencode/easytutor-live-user.json`
  missing); hosted quiz-write proof needs regeneration (no secret printing).
- Groq proof needs an allowed origin/deployment or device; hybrid runs
  local-only until then.
- Licensing review before any corpus material is ever shared.

## Release-close corrections (2026-12-07, v1.20.0)

- **Private-content provenance leak (fixed in `ce8a2db`).** The grounded tutor
  (`screens/tutor/session.tsx`) and study (`screens/tabs/study.tsx`) paths put
  retrieved private chunks into the prompt but called `askTutor` without a
  sensitivity, so they defaulted to `public`; the offline queue replayed the
  same grounded prompt with none. `lib/ai/provenance.ts`
  (`sensitivityForChunks` / `sensitivityForGrounding`) now derives provenance
  from the payload in every grounded path, and `PendingAIRequest` carries the
  captured sensitivity (legacy rows fail closed to `private`). Regression tests
  assert both grounded prompts are refused and never call `fetch`.
- **Fresh-db proof.** `supabase db reset` applies every migration including
  `20261206` and `20261207`; the DB holds 16 canonical subjects / 47 topics and
  `quiz_sessions`/`user_progress` FKs point at `subjects`/`topics`. This also
  exposed that the docs' "48 modules" was wrong — corrected to 47.
- **CI fixes.** `20261207` now skips a table/column absent on a partial schema
  (fresh DB has no `profiles.preferred_subject_id`), and the stale CI grep for
  `138 files / 759 tests` in `AGENTS.md` was replaced with the real invariant
  (no hardcoded suite count; delegate to `STATUS.md`).
- **Tag.** A first `v1.20.0` pointed at the red `5cd0ac0`; fixes `1c170bb` and
  `3b2daa9` landed, and the tag was re-cut at green `92d853f` (CI run
  `47884314703`) before any consumer.
