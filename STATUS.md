# STATUS — EasyTutor

Single source of truth for what is **live**, what is **stubbed**, and what is **blocked**.
Claims are verified against the code and gates this session, not trusted from history.

> **Backlog, ordering and effort live in [`docs/COMPLETION_TRACKER.md`](docs/COMPLETION_TRACKER.md)**,
> established by the full 2026-11-22 audit (`docs/evidence/2026-11-22-codebase-audit.md`).
> When this file disagrees with the tracker about present state, this file wins; when they
> disagree about what to do next, the tracker wins.
>
> **Readiness:** computed completeness, milestone scores and the next unblocked rows live in
> [`docs/READINESS.md`](docs/READINESS.md), generated from `docs/readiness/register.json`. Percentages are deliberately not duplicated here.

**Latest published GitHub release (2026-12-08):** `v1.21.0`, tag commit
`c21f3278915f26614ed6a4a869edcc8b57c908b6`. Its source `package.json` and
`app.json` report `1.20.3`; CI run `48131714521` failed the raw-hex gate and a
real-stack automotive test timeout. It is published, but not a green CI
release.

**Current release candidate:** `v1.21.1` (package/Expo `1.21.1`, Android
version code `12101`). Source commit `72956d7` passed CI run `48942304008`
(build, 251 RLS assertions, real-stack e2e, and authenticated accessibility
checks). It is not released yet; the tag-triggered Android APK workflow and
GitHub release remain pending.

**Candidate verification update (2026-12-11, local):** `npm run typecheck`
passed; focused document-extraction and boundary-root tests passed (3 files /
16 tests); Android `:app:createBundleReleaseJsAndAssets` passed after the
PDF.js web module was isolated from the native Hermes bundle. After an initial
run under concurrent native build load recorded 6 test timeouts, the complete
suite passed (175 files / 945 tests), and the QA runner passed. Lint passed
with 0 errors / 152 existing warnings; web export and performance budget
passed (gzip 444,493 / 450,000 B); architecture, AI, raw-hex, i18n, secrets,
and dependency-cycle gates passed (0 cycle errors / 6 existing orphan
warnings). Android `assembleRelease` passed on source commit `ff53a42`.
The 107 MB APK reports version `1.21.1`, Android code `12101`, and a debug
signing certificate; SHA-256:
`14aeb9e540e50805123b1552fecefb7c2a868beaea5731153e8c7a4973a40a5b`.
This is a local QA/sideload build only. At the time of this 2026-12-11
local-only verification, no push, tag, remote CI, or `v1.21.1` GitHub release
had been verified.

**Candidate verification update (2026-12-12, profile bootstrap + remote CI):**
CI run `48942304008` passed on source commit `72956d7`: build job, the 251-case
RLS matrix, all **13/13** real-stack e2e tests, and the authenticated WCAG
audit. The automotive and SWE journeys now complete against the ephemeral
Supabase stack, including persisted learner progress and drill retention; the
boot-sync banner recovery check also passed. Diagnosis was auth-state callback
work awaiting profile sync (`auth.getUser`) while the progress-store setter
started cloud sync. The callback now publishes session state synchronously and
defers progress/profile sync and login XP until after it returns, guarded
against stale sessions and unmounts. No database schema/governance or
onboarding semantics changed.

Local verification on the same source: `npm run typecheck` passed, `npm run
lint` passed with 0 errors / 152 existing warnings, `npm test` passed (175
files / 945 tests), QA runner passed, architecture boundary audit passed, and
`npm run build` completed the web export. The tag-triggered Android APK
workflow, GitHub release, and Play Store signing/submission remain pending.

**Android release workflow update (2026-12-12):** The first tagged workflow
run `48943103394` failed at Android SDK setup because it requested the removed
SDK package `tools`. Workflow commit `5e96d7d` now requests `platform-tools`;
CI run `48943819579` passed. Corrected build run
[`48943836783`](https://github.com/dmuhoro/EasyTutor/actions/runs/48943836783)
completed SDK setup, dependency installation, build-info generation, and
Expo prebuild, but its Gradle `assembleRelease` step remains in progress at
the latest check. GitHub log retrieval timed out, so there is no verified APK
artifact or `v1.21.1` GitHub release yet.

> The long Version/Branch summary immediately below is a historical snapshot
> (last verified 2026-12-03); the release facts above supersede it.

**Version:** 1.20.4 (patch 2026-12-08: deterministic e2e boot-banner recovery; previous 1.20.3 CI fixture patch 2026-12-08; previous 1.20.2 B7 patch 2026-12-08; previous 1.20.1 patch 2026-12-07 from web verification; tag and CI bound after push, see the release-binding notes below. Previous: `v1.20.0` → `92d853f`; `v1.19.1` annotated tag object `179e0d1` peeled to product SHA `5b161c8`; `v1.19.0` remains `88500c9` → `e074a8c`, `v1.18.0` and `v1.17.0` untouched) · **Expo SDK:** 57 · **React Native:** 0.86.3 · **React:** 19.2.3 ·
**TypeScript:** 6.0.3 · **Last verified:** 2026-12-03 (remote: green `main` CI run `47057627482` on `e074a8c` — build, RLS matrix, real-stack e2e; local full gate on the same commit: typecheck 0, lint 0 errors / 0 warnings, 141 files / 768 tests, boundaries 0, cycles 0 errors / 6 documented orphans, both secret guards, QA all systems, web export, entry 447,930 / 450,000 B, login 675,656 / 733,000 B; previous remote verification 2026-11-30, green `main` CI run `46448632147` on final docs SHA `e4e548a`, preceded by `46445438455` on `03a44ca`, `v1.18.0` tag object `a6d3565` peeled to product SHA `7f21700` and non-draft release published, hosted migration constraint, production Vercel `dpl_4yPp4uxCMYvSBWZrABYC7rqu8Fc8` READY on `e4e548a`; historical full gate, 118 files / 622 tests, login 675,543 / 733,000 B; Sprint 85 C30/GT-15/E13-T1/E13-T2 `VERIFIED-IN-CI` on runs `45893123264` / `45894081399`, tag `v1.16.7` pushed and verified (annotated `22ffd0c69fb512da074a890213d905726a65b5fd`, peeled `85bb4b7389babe8504ef462564f7bd4437d38616`, docs merge main run `45895802210` success); Sprint 84 C36/GT-19/E14-T1/E14-T2 `VERIFIED-IN-CI` on runs `45881056821` / `45882269703`, tag `v1.16.6` pushed and verified; Sprint 83 C31/GT-16 `VERIFIED-IN-CI` on runs `45875822495` / `45876273379`, tag `v1.16.5` pushed and verified; Sprint 82 GT-06/E11-T1/E11-T2 `VERIFIED-IN-CI` on runs `45869512081` / `45870030054`, tag `v1.16.4` pushed and verified; Sprint 81 C22/E10-T2 `VERIFIED-IN-CI` on runs `45852268904` / `45852837904`, tag `v1.16.3` pushed and verified; earlier C03/C04 `VERIFIED-IN-CI` on pushed green run `45780554213` with red/green proof in `docs/evidence/C03-C04-real-screen.md` and `docs/evidence/sprint78-ci-proof.md`; E11 adapter spike locally green but rejected by three failed real-stack CI attempts on run `45775046681`, reverted with evidence in `docs/evidence/sprint77-e11-ci-rejected.md`; curriculum source-status real-screen proof in `docs/evidence/sprint76-curriculum-status-badge.md`; earlier E11 rejections in `docs/evidence/sprint59-mastery-unification-rejected.md` and `docs/evidence/sprint62-mastery-headroom-rejected.md` remain historical); earlier 2026-11-25 full gate run, due-review + actionable recommendation real-screen proofs in `docs/evidence/sprint60-spaced-repetition-surface.md` and `docs/evidence/sprint63-recommendation-surface.md`; earlier 2026-11-24 full gate run, secret-boundary verification
and attached Android device in `docs/evidence/2026-11-24-verification-and-secret-boundaries.md`;
release `v1.16.0`; Sprint 33 gate proof in `docs/evidence/2026-11-23-lighthouse-80.md`; Vercel
access and production browser Lighthouse attempt in

`docs/evidence/2026-11-23-vercel-access-and-live-proof.md`; earlier proof in
`docs/evidence/2026-11-22-codebase-audit.md` and `docs/evidence/phase2-settings-port.md`;
M1 proof in `docs/evidence/m1-final-gates.md`) ·
**Branch:** `main` after PRs #13–#17 merged via merge commits and the `v1.16.0` release commit.
Release tag `v1.16.0` pushed by agent authorization from Daniel. Supabase Preview check on
`1595d84` (where the RLS idempotency fix landed) and on `50e2329` is **success**.
Vercel CLI HTTP **and browser** access confirmed for `dmuhor01/easytutor` on 2026-11-23 using a
fresh short-lived OIDC token; a temporary, narrowly scoped Trusted Sources rule allowed production
browser access for measurement and was reverted immediately afterwards (`trustedSources: null`).
Merging to `main` triggers the automatic Vercel production deployment.
Production browser Lighthouse on this host was **below 80** (`/` 65→71, `/login` 74→66; TBT
520–760 ms) and is NOT claimed as a pass; live browser/device proof remains blocked — see
`docs/evidence/2026-11-23-vercel-access-and-live-proof.md` and
`docs/evidence/p0-live-proof-attempt-2026-11-19.md`.

**Verification update (2026-12-05):** the hosted authenticated **email core loop**
is proven end-to-end (Playwright, Chromium 390×844) against the real production
project `iypoln…`: sign in → `/onboarding` → 7-step setup wizard → `Setup
complete!` → `Start Learning` → Home → reload persistence. Observed
`[PROFILE] Sync success`, governed `profiles`/`user_progress`/`cached_roadmaps`
reads at `200`, no page errors, and no `portal_type`/`42703` failures. Three
blocking defects were fixed and verified: (1) `lib/normalize.ts` turned an
explicit `onboarding_complete: false` into `true` (onboarding bypass) — now
compared against literal `true` with a fail-first test; (2) the hosted
`portal_type` columns were missing on `user_progress`, `quiz_sessions` and
`cached_roadmaps` — reconciled by additive migration
`20261205_portal_type_reconcile.sql` (applied with consent); (3) the quiz-history
`topics(title)` embed broke on drifted FK metadata — sync now retries bare
columns. Gate: typecheck 0, lint 0/0, **143 files / 784 tests**, boundaries 0,
QA all systems, web export. Local AI smoke: `qwen3:4b` responds,
`nomic-embed-text` returns 768-dim embeddings; hosted `ai-proxy` has
`GROQ_API_KEY` by name. Evidence:
`docs/evidence/2026-12-05-hosted-email-loop-and-schema-reconcile.md`. **Open
blockers (owner: Daniel):** canonical `subjects`/`topics` are empty on hosted
(data still in `legacy_topics`), so topic-id resolution and quiz *writes* remain
blocked; `user_topic_progress` is absent (unused); the Android device is offline,
so native blank-screen interop and on-device Google OAuth stay unverified.

**Verification update (2026-12-08, B7):** the governed pipeline executor's last
three synthetic fallbacks (`fallbackOutput`, `fallbackQuestion`,
`fallbackSingleQuestion`) are **removed and grep-clean**. Empty provider text
stays `''`; `quiz_generation` returns `questions: []` + `notCovered`; a failed
single-question parse returns `options: []`, `correct: -1`, `notCovered: true`.
Quiz prefetch now gates promotion through `readAnswerableQuizQuestionOutput`
(`lib/pipelineOutputs.ts`), rejecting uncovered/optionless payloads. Three
red→green controls observed RED before the fix and GREEN after
(`tests/flows/pipelineExecutor.failClosed.test.ts`). Gate: typecheck 0, lint 0
errors / 152 warnings, **155 files / 830 tests**, boundaries 0, ai-boundary
PASS, i18n PASS, cycles 0 errors / 6 documented orphans, QA all systems, export
PASS, entry 441,256 / 450,000 B, secret guards PASS. Source + test proven
locally only; no DB/deploy change. Evidence:
`docs/evidence/2026-12-08-b7-synthetic-fallback-removal.md`. **Still open:**
hosted quiz-write (B10, owner-gated), on-device verification (no device),
SWE `UNI-SWE-*` seed (B2–B5).

**Verification update (2026-12-08, v1.20.3 CI fixture):** CI run `48057326809`
on `v1.20.2` (`e54e7a0`) failed one real-stack e2e test: the automotive spec's
onboarding fixture could be clobbered by the app's asynchronous default-profile
insert (`app/_layout.tsx:155-161`, `onboarding_complete: false`). The fixture now
waits (bounded 15 s) for the app-created row, upserts `onboarding_complete:
true`, and asserts it before reload; the URL assertion is unchanged. Local real
stack: **9/9** e2e passed. Test tooling only — no product/DB change. Evidence:
`docs/evidence/2026-12-08-ci-automotive-onboarding-fixture.md`.

**Verification update (2026-12-08, v1.20.4 CI banner):** CI run `48058637995` on
`v1.20.3` (`2342a42`) was green on build and the RLS matrix and green on the
onboarding fixture, then failed the quiz test on a different transient: the
bounded boot-sync banner (`app/_layout.tsx:86-95`, rendered `z-50` at
`:356-370`) covered the roadmap header "Exams (Quiz)" control
(`screens/university/[course]/roadmap.tsx:133-145`). The spec now clears the
banner through its own Retry recovery (`app/_layout.tsx:362-367` ->
`setProfileError(null)` at `:176`) before the reload and before the quiz click,
and a new control forces a real 500 to assert the banner clears. The control
was observed **RED** without the Retry step and **GREEN** with it; local real
stack is **10/10** e2e. Test tooling only — no product/DB change. Evidence:
`docs/evidence/2026-12-08-ci-automotive-boot-banner.md`.

**v1.20.4 follow-up (2026-12-10):** the `v1.20.4` tag now points at
`b597264243f7cf07d19539b78a55a7142ccc5eab`; CI run `48589279115` passed.
No GitHub Release or Vercel deployment proof is recorded for this tag. The
later-published GitHub release `v1.21.0` points at `c21f3278915f26614ed6a4a869edcc8b57c908b6`,
whose package/app version is `1.20.3`; its CI run `48131714521` failed the
raw-hex gate and a real-stack automotive test timeout. The `v1.21.1` candidate
is tracked separately below and must not be described as released before its
own tag, CI, and release are verified.

**SWE solidification (2026-12-10):** (a) the hosted SWE seed is **verified
read-only**: production counts show 12 `UNI-SWE-*` subjects and 36 topics.
This confirms canonical seed rows only, not a hosted learner drill or quiz
write. Evidence:
`docs/evidence/2026-12-10-swe-hosted-seed-verification.md`. (b) One
real-stack browser e2e for the SWE drill journey is written and registered
(`tests/e2e/sweDrill.demo.spec.ts`, in `playwright.demo.config.js`
`testMatch`): sign-up → `/swe/drill` → first recall challenge answered →
`Correct` + concept note → second challenge → retention row read back.
Typecheck 0, spec lint 0/0, hermetic suite unaffected (still 168/169 files,
913/915; only the 2 environmental `boundary-roots` gates red). **Not executed**: local Supabase stack was unavailable (no Docker daemon)
and a hosted learner-flow run is owner-gated (B10). Evidence:
`docs/evidence/2026-12-10-swe-drill-e2e.md`. Uncommitted mechatronics
Sprints A/B work is also in the tree, undocumented here pending its own
binding.

**Mechatronics Sprints C–F (2026-12-10, local, unpushed):** C wires
`UNI-IMT-*` through the picker/roadmap/quiz chain (concat resolvers, real
topicId, `imtDraftBadge` en/fr/sw, lazy route reuse, no engine change). D
threads tier/domain metadata end-to-end (library selectors defaulting from
the taxonomy unit, `lib/library.ts` + `governedImporter.ts` validation,
JSONB-only, license/privacy unchanged, absent keys omitted). E adds pure
tier-aware retrieval weighting (`weightChunksByTierAndDomain`, wired into
both retrieval paths) plus the ADR-009 matrix proving tier-tagged private
chunks never reach hosted. F carries the 4-node DAG in
`learning_goals.data` (both save sites, re-validated on load), renders the
path breadcrumb in the self-directed roadmap, and routes `KE-IND-*`
explore cards to `/self-directed/roadmap` (SWE/other routes unchanged).
Initial C–F binding gate after red cleanup (2026-12-10, before the later
boundary-gate regression additions):
`npm test` **174/174 files / 943/943 tests** (the 2 environmental
boundary-roots reds in that run were subsequently made deterministic), typecheck 0, full lint 0 errors / 152
warnings (baseline exact, zero new), boundaries PASS, ai-boundary PASS,
no-raw-hex PASS (366 files), cycles 0 errors / 6 documented orphans,
i18n PASS (86 screens), secrets PASS, QA all systems, build exit 0,
perf:budget PASS (gzip 444,494 / 450,000 B, 45 route chunks; IMT taxonomy
rides entry via constants exactly like SWE/automotive). Red cleanup: the
one first-party hex hit uses the existing `COLORS.text.inverse` token;
the vendored Mozilla PDF.js worker is explicitly excluded from the hex
gate with its upstream named; `.cursor` is classified as editor config
(parallels `.vscode`) — both gates still fail closed on fixtures plus a
live hex probe. The e2e cache-assertion softening matches the real
best-effort contract (`lib/quizProvider.ts` warn-and-continue). No
DB/device proof on this host. Evidence:
`docs/evidence/2026-12-10-mechatronics-cdef.md` (C–F verification) +
`docs/evidence/2026-12-10-cde-binding-red-cleanup.md` (binding + red
cleanup); build record `sprints/sprint_13x_mechatronics_bcdef.md`.
No hosted mechatronics seed/write, physical-device, or production learner-flow
proof is claimed; the candidate release binding is pending.

**Verification update (2026-12-08, B2 SWE taxonomy + seed):** the learner's
Software Engineering corpus is a Layer-1 structure-only taxonomy + idempotent
seed, mirroring the automotive Layer-1 pattern. `src/knowledge/taxonomies/swe.ts`
is the single source (`SWE_SCHOOL`, `UNI-SWE`, 12 `UNI-SWE-*` subjects in
Foundations / Core Engineering / Applied Practice, `DRAFT` status); both
registries append it (`curriculum.ts` UI path, `index.ts` validator path);
`constants/subjects.ts` (+12) and `constants/topics.ts` (+36) carry parity;
`supabase/migrations/20261208_swe_curriculum_seed.sql` is transactional and
idempotent with stable-UUID topic ids derived offline via `sweTopicId()`.
The 36 module titles close the spec's owner-filenames gap (no owner index
exists in-repo) and are locked by the seed-drift test. Gate on the touched
area: SWE + automotive suites **22/22**, typecheck 0 errors, lint 0 errors
(152 warnings pre-existing, zero from B2 files), boundaries 0. No portal,
facade, or picker/roadmap/quiz change (B3/B5 out of scope). Evidence:
`docs/evidence/2026-12-08-swe-b2.md`. **Still open at B2 time:** B3–B5
(edges, packs, wiring), hosted quiz-write (B10, owner-gated), on-device
verification.

**Verification update (2026-12-08, B3+B5 SWE credential-free):** SWE
skill-graph edges + diagnostic bank follow the math/physics bank pattern
into the shared `runSubjectJourney` (`src/domain/swe/skillGraph.ts`,
`diagnosticBank.ts`, `learningJourney.ts`; no new engine) — 8 skills, 7
acyclic edges, 8 provisional internally-authored probes, 0.7 scoring rule.
Picker/roadmap/quiz chain carries a real canonical `topicId` for SWE:
`topics.tsx` lists automotive + SWE modules (disjoint prefixes, no
dropping branch), `school-details.tsx` routes SWE courses to the picker,
roadmap/quiz screens forward `routeTopicId` unchanged, and a new
`sweDraftBadge` ships in en/fr/sw. Gate on the touched area: new suites
4/4 files, 8/8 tests; neighbors (automotive flow+screen, locale parity,
math graph+journey, B2 lockstep) 27/27; typecheck 0 errors, lint 0 errors
(152 warnings pre-existing, zero from new/touched files), boundaries 0.
Local proof only — no hosted write, no secrets. Evidence:
`docs/evidence/2026-12-08-swe-b3-b5.md`. **Still open:** B4 packs, hosted
quiz-write (B10, owner-gated), on-device verification, push of `8631b6b`
+ this commit (remote denies anonymous write; owner must push).

**Verification update (2026-12-08, B8 SWE facade migration):** the 6
spec-named legacy `.from()` sites (`lib/progress.ts` ×3, `lib/quizProvider.ts`
×2, `lib/api.ts` ×1; spec `sprints/sprint_115_swe_b8_facade_migration.md`)
now route through `lib/governedIntelligence.ts` (`governedQuery` /
`governedWrite`) with portal resolution and fail-closed semantics preserved —
no behavior change beyond routing. Two spec-flagged decisions recorded in
`sprints/sprint_116_swe_b8_facade_migration_impl.md`: §1.3 uses read-then-upsert
on `(user_id, topic_id)` because governed `update` scopes by owner+portal only
(would touch every topic row), and `fetchCachedFromDB` resolves the session
user when no `userId` is threaded, failing closed to `[]` unauthenticated.
Gate on the touched area: new `tests/flows/b8.facadeMigration.test.ts` 7/7
(RED 5/7 on pre-B8 code, GREEN after), neighbors all green, typecheck 0
errors, lint 0 errors (152 warnings pre-existing), boundaries 0. Local proof
only — no hosted write, no secrets. Evidence:
`docs/evidence/2026-12-08-swe-b8.md`. **Still open:** B4 packs, hosted
quiz-write (B10, owner-gated), on-device verification.

**Verification update (2026-12-08, B4 SWE packs + drills):** implemented
spec `sprints/sprint_116_swe_b4_packs_drills.md` (impl
`sprints/sprint_117_swe_b4_packs_drills_impl.md`): DRAFT-only
`SwePackSchema` + `validateSwePackSources()` + fail-closed `runtime.ts` in
`src/domain/swe/` with seed `packs/swe-foundations-starter.json` (DRAFT
0.1.0, B2 subjects 1–2, structure-only); `lib/sweReview.ts` fail-closed
adapter (queue drains only via `Database.governedWrite`, university
portal); lazy `screens/swe/SweDrillScreen.tsx` + `app/swe/drill.tsx` with
the honest no-due empty state; 22 new tests incl. all 7 red controls
red→green and a staged-candidate not-shipped check. Deliberate deviation:
pack-level `subjectId` is the band id `UNI-SWE-FOUNDATIONS` while
per-subject attribution lives on `topicTag`s (pinned for seed-drift
re-verification once B2 merges); no separate CI script exists for language
packs either, so vitest (`npm test`, the CI gate) is the validation gate.
Full green gate: typecheck 0 errors, lint 0 errors (152 warnings
pre-existing), `npm test` 164 files / 879 tests, boundaries 0, QA
`[QA] SUCCESS`, web export clean. Local proof only — no hosted write, no
secrets. Evidence: `docs/evidence/2026-12-08-swe-b4.md`. **Still open:**
hosted quiz-write (B10, owner-gated), on-device verification.

**Verification update (2026-12-08, B6 project submissions):** implemented spec
`sprints/sprint_118_swe_b6_submissions.md` (impl
`sprints/sprint_119_swe_b6_submissions_impl.md`): additive + idempotent
`supabase/migrations/20261209_project_submissions.sql` (class user, owner
`user_id`, `topic_id` UUID FK into `topics`, natural key
`UNIQUE (user_id, topic_id, title)`, 4 forced `et_` owner policies, WITH CHECK
anti-rehome, fail-closed post-conditions); `TABLE_GOVERNANCE` entry
(`user_id`, non-portal — no `portal_type` column by design); new
`lib/projectSubmissions.ts` (submit upserts on the natural key and lists via
`governedQuery`/`governedWrite` only, validated + fail-closed); new
`components/ProjectSubmissions.tsx` portfolio evidence + submit form surfaced
on the progress screen (12 new `t()` keys in en/fr/sw); RLS matrix wired
(fixture mirror, runner applies 20261209 twice, new user-kind SPEC entry with
owner/cross-owner/anon assertions; unhardened branch untouched so the red
control still fails). New `tests/flows/projectSubmissions.flow.test.ts` 6/6
(submit→readback, validation/unauthenticated/read-error/write-error
fail-closed, no-direct-DB negative control). Full green gate: typecheck 0,
lint 0 errors (152 warnings pre-existing), `npm test` 165 files / 885 tests,
boundaries 0, ai-boundary PASS, i18n PASS, QA SUCCESS, web export clean.
Local proof only — no hosted write, no secrets; real-PostgREST matrix is
CI-executed (no docker daemon on this host). Evidence:
`docs/evidence/2026-12-08-swe-b6.md`. **Still open:** hosted quiz-write (B10,
owner-gated), on-device verification, push of this commit (owner pushes).

**Verification update (2026-12-08, B9 offline caches):** implemented spec
`sprints/sprint_120_swe_b9_cache_trace.md` (impl
`sprints/sprint_121_swe_b9_impl.md`). Both §2 dispositions are Option B
(keep-as-is, behavior-pinned) with zero production-logic change (one
comment-only key-ownership table in `lib/cache.ts`): `LocalCognitiveStore`
stays unwired (repo-wide walk finds zero production importers;
`executeGeneric` still rejects) and `lib/cache.ts` (`cache_res_*` /
`cache_topics_*`) stays the screen-serving cache while the three
`Offline*Cache` modules stay the inference-layer cache (no render-layer
file imports any B9 engine/store module). New
`tests/runtime/offline-cache-wiring.test.ts` (8 tests: per-cache engine-deep
wiring through `LocalInferenceEngine` + `OfflineInferenceEngine.tryCache`,
miss/context-mismatch fail-closed) and
`tests/screens/study-offline-cache.test.tsx` (4 tests against the REAL
`screens/tabs/study.tsx`: seeded `cache_res_*` renders offline with no
`askTutor` call; unseeded offline renders the honest empty state; offline
rail limited to cached topics with zero `offline_*` keys present; failed
request queued then replayed with byte-identical payload, drained, persisted
and rendered exactly once). Gate: typecheck 0 errors, lint 0 errors (152
warnings pre-existing, touched files warning-clean), touched suites 19/19
green, boundary validator 0 violations; full `npm test` 895–896/897 with the
only red a 5 s `boundary-roots` subprocess timeout under full-suite load,
green on isolated re-run (14/14). Local proof only — no hosted write, no
secrets, no device. Evidence: `docs/evidence/2026-12-08-swe-b9.md`.
**Still open:** hosted quiz-write (B10, owner-gated), on-device verification,
push of this commit (owner pushes). Observed (not fixed, out of scope):
zustand-persist rehydrate landing mid queue-replay can refire the replay
effect (no in-flight guard).

**Verification update (2026-12-08, SWE explorer cross-link):** implemented
spec `sprints/sprint_122_swe_explorer_crosslink.md` (impl
`sprints/sprint_123_swe_explorer_impl.md`). Single conditional in
`screens/explore.tsx` `renderSubject.onPress`: `UNI-SWE-*` cards route to the
governed drill (`/swe/drill` + canonical `subjectId`, recorded choice per
spec §2.1); all other cards keep `/study` + `subjectId`. No taxonomy/registry
edit, no new portal, no self-directed change, no new imports in the render
layer (`lib/sweReview.ts` still pins `SWE_PORTAL = 'university'`). New
`tests/screens/explore-swe-crosslink.test.tsx` (3 tests: SWE drill routing
with canonical id, non-SWE unchanged, no-direct-DB / portal-pin negative).
Gate: typecheck 0 errors, lint 0 errors (152 warnings pre-existing, touched
files warning-clean), touched + neighbours 7/7
(`explore-swe-crosslink` 3/3, `swe-drill` 3/3, `universitySweQuiz` 1/1),
boundaries 0. Local proof only — no hosted write, no secrets, no device;
NOT pushed (owner pushes). Evidence:
`docs/evidence/2026-12-08-swe-explorer.md`.

**Verification update (2026-12-08, SWE web):** `npm run build` exit 0 on
post-cross-link HEAD; `dist/_expo/static/js/web/` ships the governed drill
as its own lazy chunk (`SweDrillScreen-d92a0cb6f7b27d6c4d8b124c7e74f976.js`,
never in the entry chunk). `npm run smoke:live` all `200` (`/` 1281 ms,
`/login` 573 ms, manifest 498 ms, entry 4838 ms) — but production serves
the pre-push bundle (`entry-d362d354…`), so no SWE route is live on the URL
yet; live-URL SWE proof waits on the owner push + Vercel rebuild. On-device
walk blocked: `adb devices` is empty inside this sandbox (host-side
visibility unresolved). Evidence:
`docs/evidence/2026-12-08-swe-web-verification.md`.

**Verification update (2026-12-07, owner-host observed):** six-command gate
pasted by owner — typecheck 0, lint 0 errors / 152 warn-only, 151 files /
818 tests pass, boundaries 0, QA all systems, web export ok. Recorded in
`docs/evidence/2026-12-07-easytutor-gate.md`. Tree-top entry claims 153/821
(Sprint 110), so re-run on current HEAD before push.

**Release binding (2026-12-05):** `v1.19.1` was cut from product commit `5b161c8`
as annotated tag object `179e0d1`, pushed and verified with `git ls-remote`
(peeled `5b161c8`), and published as a non-draft, non-prerelease GitHub release.
CI run `47521571851` is green on the exact tagged SHA (build incl. entry budget,
RLS matrix 251 assertions, real-stack e2e). An earlier `v1.19.1` tag was cut on
`da2e8e6` but removed before any release because that SHA's build job failed the
entry budget; `v1.19.0` and older tags were never moved.

**Verification update (2026-12-05, CI):** the first CI run on `da2e8e6`
(`47518937618`) failed only the web entry budget (`450,109 B` gzip vs the
`450,000 B` cap; the RLS matrix and real-stack jobs were green). The cap was
**not** raised. The entry path's two `cn()` users (`Toast`, `Skeleton`) were
the only reason `tailwind-merge`+`clsx` sat in the boot chunk; both now join
their class strings directly, and the library moves to lazy chunks. Re-measured
entry: `439,914 B` gzip / `1,671,184 B` raw, 42 route chunks; local gate on the
fix is typecheck 0, lint 0/0, 143 files / 784 tests, both secret guards green.

**Verification update (2026-12-02):** KiloCode's PRs #118–#120 are merged. Their exact main SHA `d34fa02` has GitHub Actions CI run `46744748481` green (build, RLS matrix, real stack). Independent local verification after the corrective changes is recorded in `docs/evidence/sprint102-kilo-report-verification.md`; that worktree was uncommitted at the time of the report, and the later Sprint 104 product commit `e074a8c` is covered by green CI run `47057627482`.

**Sprint 104 G-27 semantic cleanup (2026-12-03):** the remaining fabricated
fallbacks are gone. The verified AI and quiz paths now return explicit failure
or `null` instead of a deterministic static question, a scripted voice
transcript, a starter roadmap, or a canned explanation; the study screen tells
the learner that speech recognition is unavailable instead of sending invented
input to the tutor. Weakness-prediction confidence is derived from the share of
observed evidence sources instead of a fixed 90, and intervention/learning-plan
figures are bounded planning weights rather than promised mastery percentages.
Two guards now scan the exported `dist/` bundle as well as every source
directory; red/green controls were observed with a disallowed
`EXPO_PUBLIC_*` name and fake key material. G-27 is **DONE**; R7 and R8 are
**MET** for this change. Broader device/owner gates are unchanged. See
`docs/evidence/sprint104-g27-semantic-cleanup.md`.

**Sprint 104 release closeout (2026-12-03):** `v1.19.0` was cut from product
commit `e074a8c` as annotated tag object `88500c9`, pushed and verified with
`git ls-remote` (peeled `e074a8c`), and published as a non-draft GitHub release.
The exact tagged SHA passed CI run `47057627482` (build, RLS matrix, real-stack
e2e). This documentation closeout follows on `main`; device-, owner- and
live-AI-gated claims remain blocked, not implied.

**Sprint 104 local verification (2026-12-02):** G-27's live runtime metrics were
corrected to report observed connectivity and explicit unknowns for unavailable
hardware/resource measurements. Local model/cache misses and unsupported offline
operations fail closed instead of returning synthesized learning content. G-28 then
removed the 106 `no-unused-vars` lint warnings: 96 were dead bindings/clauses
(safely removed), and the remainder exposed real defects that were fixed with
tests — a prerequisite cycle guard, fail-closed ownership/query errors, correct
`user_id` attribution on delayed event flushes, validated `recordAgeVerification`,
and quiz difficulty now seeded from stored topic mastery instead of a pinned 50.
Three callerless `prefetch` no-op stubs were removed rather than left claiming a
capability they did not provide. Full gates passed: typecheck, lint (**0 errors /
0 warnings**), Vitest (**138 files / 759 tests**), architecture, QA runner and Expo
web export. `lint:cycles` is at 0 errors / 6 orphan warnings; the graph was
strengthened (`tsPreCompilationDeps`) so type-only imports count, and the 6
remaining orphans are genuine unwired modules documented below. See
`docs/evidence/sprint104-g27-truthful-runtime.md` and
`docs/evidence/sprint104-g28-lint-debt.md`. G-27's runtime layer landed here;
the broader semantic marker cleanup landed on 2026-12-03 and is recorded above.

**Sprint 103 progress (2026-12-02):** G-18 now has real narrow/wide screenshots,
an exported-artifact installability audit, CI and mobile browser asset checks.
G-19 now enforces 44×44 CSS px minimum web targets; desktop Playwright proves
login target sizes, and axe reports zero violations across 48 checks of `/`,
login, study, and quiz at 360/390/768/1280 px. Physical-device PWA installation is
now **proven**: Chrome 158 on the attached Android 16 device created WebAPK
`org.chromium.webapk.a4b64a6ada62937ad_v2` at 2026-12-04 15:12:45 and the installed
app launches in a standalone window rendering the cached shell. Native touch targets,
complete route coverage, an authenticated PWA flow, and native assistive-technology
review are still not proven. See
`docs/evidence/2026-12-04-pwa-device-install-proof.md` and
`docs/evidence/sprint103-g18-pwa-installability.md` and
`docs/evidence/sprint103-g19-web-targets.md`.

> This file was rewritten in W1-0. Older per-sprint gate numbers in `sprints/` and
> `CHANGELOG.md` are historical records, **not** claims about current `HEAD`. Current M1 numbers
> are in `docs/evidence/m1-*.md`; older evidence is in `docs/evidence/wave1-*.md` and
> `docs/evidence/sprint21-stitch-ui.md`.

---

## Current state at a glance

**Sprint 106 spec — Automotive curriculum path (2026-12-05, SPEC only, no
behaviour changed):** the learner's local Automotive Engineering corpus (4 basic
+ 12 core units) will be modelled as a school in the **University portal**
(structure only — no copyrighted text committed), with the canonical
`subjects`/`topics` seeded, the `legacy_*` FKs repointed, the quiz write path
carrying a real `topicId`, local private ingestion, and provenance-gated hybrid
AI. Decisions and real `file:line` boundaries are in
[`sprints/sprint_106_automotive_curriculum.md`](sprints/sprint_106_automotive_curriculum.md).
Layers 1–5 are **implemented** (2026-12-06, unreleased): automotive school +
module picker + persisted quiz writes, local PDF/DOCX ingestion, and
provenance-gated grounded quizzes — full local gate green (typecheck 0,
lint 0/0, 151 files / 818 tests, boundaries 0, QA all systems, export, entry
441,226 / 450,000 B). Build record:
[`sprints/sprint_107_automotive_layers_1_to_5.md`](sprints/sprint_107_automotive_layers_1_to_5.md);
evidence:
[`docs/evidence/2026-12-06-automotive-layers-1-to-5.md`](docs/evidence/2026-12-06-automotive-layers-1-to-5.md).
Still open: hosted quiz-write proof (needs a production test user), on-device
verification (device offline), Groq hosted origin. Hosted canonical data is now
**production-confirmed** (2026-12-08): 16 subjects / 47 topics, canonical FKs,
migrations `20261205/06/07` applied. See the B1 note below.

**Sprint 110 aliveness — Steps 5–7 (2026-12-06, shipped in v1.20.0):** Settings shows a generated
`Build {version} · {sha} · {date}` stamp (`scripts/build-info.mjs` →
gitignored `constants/buildInfo.ts`, wired into `prebuild`/`postinstall`;
`app.json` aligned to the release version); Home sync chip shows the honest
pending count (`Syncing · n` from progress + queued task syncs, contract
gained `pendingSyncCount`); entry budget holds at 441,259 / 450,000 B gzip
with 44 route chunks; `npm run smoke:live` proves `/`, `/login`, manifest and
entry JS all `200` on production and exits 1 on a dead origin. Full local
gate green (typecheck 0, lint 0 errors, 153 files / 821 tests, boundaries 0,
i18n PASS, secret guards PASS, QA all systems, export). Evidence:
[`docs/evidence/2026-12-06-sprint110-aliveness.md`](docs/evidence/2026-12-06-sprint110-aliveness.md);
spec: [`sprints/sprint_110_product_aliveness.md`](sprints/sprint_110_product_aliveness.md).
Blocked at release: on-device verification needs a
connected Android device (none attached); live-URL proof of the footer/chip
needs the Vercel rebuild after push; login-route transfer figure re-runs in CI.
The hosted seed/FK migrations were later observed applied on production
(2026-12-07, `supabase migration list --remote`; not pushed by this session).

**B1 hosted canonical data — production-confirmed (2026-12-08):** read-only
verification against production `easytutor` (`iypolnvuwgdxzxviyxqr`):
`supabase migration list --remote` shows `20261205/20261206/20261207` applied;
public-read PostgREST counts return **`subjects` 16 / `topics` 47** (all
`UNI-AUTO-*`, level `university`; 0 `sd-*`), `legacy_subjects` 8 /
`legacy_topics` 13; owner SQL confirms all five domain FKs reference canonical
`subjects`/`topics` (not `legacy_*`). **No repair write needed.** Hosted
quiz-write proof still needs a production test user (owner-gated). Evidence:
[`docs/evidence/2026-12-07-b1-hosted-verification.md`](docs/evidence/2026-12-07-b1-hosted-verification.md).
**Sprint 126 canonical Mathematics seed + fail-closed writes (2026-12-22, local
proof only):** `quiz_sessions` and `user_progress` now resolve local topic IDs
(`hs-math:algebra`) through `constants/topics.ts` to canonical DB UUIDs via
`lib/resolveTopicId.ts` before any read/write, and `lib/quizProvider.ts` /
`lib/progress.ts` propagate `[DB WRITE FAILURE]` instead of swallowing FK/save
failures (`QuizEngine` shows an explicit error and awards XP only after the
progress row is durable). Additive migration
`supabase/migrations/20261222_hs_math_curriculum_seed.sql` seeds `hs-math` +
6 KCSE topics at deterministic UUIDs in lockstep with `canonicalTopicId()`.
Red controls: write boundary `7 failed / 1 passed`, seed lockstep
`2 failed / 2 passed`, multi-row PostgREST fix `2 failed / 2 passed`; green on
the final CI-fix tree: targeted `30/30`, seed `4/4`, multi-row + neighbours
`16/16`, `npm test` 178 files / 961 tests, typecheck/lint/boundaries/secrets/
i18n/no-raw-hex/AI-boundary/readiness PASS, `npm run build` + `perf:budget`
PASS (gzip 444,839 / 450,000 B), `npm run e2e:full` 13/13 PASS. PR #123
CI fixes: `executeGovernedWrite` no longer calls `.single()` on array
payloads; `lib/resolveTopicId.ts` dynamically imports `constants/topics.ts`;
`screens/university/[course]/roadmap.tsx` focus-scopes its delayed feedback
modal so it cannot cover the quiz. Evidence:
[`docs/evidence/S126-write-boundary-and-math-seed.md`](docs/evidence/S126-write-boundary-and-math-seed.md);
spec: [`sprints/sprint_126_canonical_math_and_fail_closed_writes.md`](sprints/sprint_126_canonical_math_and_fail_closed_writes.md).
**Applied to production (owner gates 3 & 4 PASS, 2026-12-23):** after the
Supabase DB password reset, `supabase migration up --remote --yes` applied
`20261222_hs_math_curriculum_seed.sql`; read-only verification confirmed
`subjects(id='hs-math') = 1` and all six canonical `topics` UUIDs in order
1–6 (`Algebra` `525293cf-…`, `Geometry` `efcd8224-…`, `Trigonometry`
`64bb289b-…`, `Statistics` `16c4a3a5-…`, `Numbers` `f0671145-…`, `Calculus`
`63fdf56f-…`). **BLOCKED (owner: Daniel):** PR #123 CI checks and merge,
Gate 5 non-Daniel production test learner, Gate 6 hosted origin reachability
(`*.vercel.app` edge TCP timeout on both hosts), hosted B10 learner journey.

Product decision (D1): Software Engineering is canonically `UNI-SWE-*` in the
`university` portal, cross-linked to the `knowledge_explorer` free-form rail;
its seed is a future migration, not guessed here.

**Release binding — v1.20.1 (2026-12-08):** cut from `bd85eac` (annotated tag
object `f2edce4`, peeled `bd85eac`), from real-browser verification of the
v1.20.0 automotive path. Non-draft release published; green `main` CI run
`48037349743` on that SHA (RLS matrix 251 assertions, build, real-stack e2e).
Production Vercel rebuilt on the push and serves a new entry bundle
(`entry-d1b38696…`, 1,676,538 B); `npm run smoke:live` returned `200` for `/`,
`/login`, `manifest.json` and the entry JS. Contents: web file-picker fix,
Sheet stacking fix + regression test, automotive e2e proof (9/9), and the B1
hosted production verification. Local gate: typecheck 0, lint 0 errors / 153
warnings, 154 files / 825 tests, boundaries 0, ai-boundary PASS, i18n PASS,
cycles 0 errors, QA all systems, build PASS, entry 441,263 / 450,000 B gzip,
secret guards PASS.

**Release binding — v1.20.0 (2026-12-07):** cut from `92d853f` (annotated tag
object `e724752`, peeled `92d853f`) after a full local green gate (typecheck 0,
lint 0 errors / 152 tracked warnings, 153 files / 824 tests, boundaries 0, i18n
PASS, secret guards PASS, QA all systems, web export PASS, entry 441,262 /
450,000 B gzip) and green `main` CI run `47884314703` (RLS matrix 251
assertions, build, real-stack e2e). A first `v1.20.0` tag pointed at `5cd0ac0`,
whose CI failed on a fresh-db FK-repoint assumption and a stale AGENTS.md grep;
both were fixed (`1c170bb`, `3b2daa9`), and the tag was re-cut at `92d853f`
before any consumer. A fresh-db reset now applies all migrations (16 subjects /
47 topics, quiz/progress FKs on canonical tables). Contents: Automotive Layers
1–5, the private-content provenance leak fix, Sprint 108 governance and Sprint
110 aliveness. Hosted canonical data was later verified applied and populated
(2026-12-08, see the B1 note above); this release pushed no migration.

**Sprint 103 local verification (2026-12-02):** commit hooks passed typecheck,
lint (0 errors / 114 warnings), and Vitest (135 files / 749 tests). The exported
PWA asset audit passed; mobile smoke passed 9/9; desktop interaction/44 px
target check passed 1/1; hydrated axe audit passed 48/48 with zero violations.
Architecture boundary validation and the full QA runner passed; the latest
production web export also completed successfully. Remaining tracked debt is remeasured in
`docs/evidence/sprint103-debt-remeasurement.md` and remains open.

**Latest verification (2026-11-29):** `main` `7e2838d` full CI run `46258840458`
success on `build`, `RLS matrix` and `Real stack`; Sprint 99 PR head `4edca95`
was green on run `46258497578`. Earlier Sprint 99 runs `46250049929`,
`46249724048`, Sprint 98 runs `46244904790` / `46244581622` / `46242730322` /
`46242398110`, Sprint 97 runs `46238807176` / `46238486580`, Sprint 96 runs
`46179825843` / `46180196822`, Sprint 95 runs `46171875879` / `46172287545`,
Sprint 94 runs `46168011369` / `46168398065`, Sprint 93 runs
`46165299017` / `46165672554`, Sprint 92 runs `46163014903` / `46163381101`
and Sprint 91 runs `46160249574` / `46160621570` remain green on their exact
SHAs. Local gate: typecheck 0,
lint 0 errors, **121 files / 646 tests**, boundaries 0 violations, QA all systems
verified, web export OK, perf budget and login route PASS. **Merged main gate after
integrating v1.17.0:** typecheck 0, lint 0 errors, 129 files / 690 tests, boundaries
0 violations, i18n, no-raw-hex, governance, imports, AI boundary, QA all systems
verified, web export, perf budgets. Branch-local gates were 125 files / 664 tests
(S101 W1–W3) and 125 files / 672 tests (German L0–L6); neither was used as the
merged ratchet. **Observed promotion proof:** green `main` runs
`46292889285` (`485bd79`, German integration), `46294311104` (`71b388f`, 1.18.0
source prep) and `46296287152` (`1bab683`, proof docs), all with `build`, `RLS matrix`
and `Real stack` successful. Their Vercel production deployments
`dpl_5dPmRBZnhTEfAXfuhKqPsH8Niq5y`, `dpl_7L3nxSvJTSUv7YRLeUchHw97y3YK` and
`dpl_AYXTdqf9gCimoLEgm3VwnaDQsNPp` are `READY` and aliased to
`easytutor-ten.vercel.app`; HTTP `200` observed on `/` and `/login`. Hosted
migration `20261129` is present and the real constraint
`uq_learning_retention_natural_key` exists with RLS enabled. Older promotion proof
remains green `main` run `46129002216` and green dispatched `flake-proof` run
`46129273576`, both pinned to the earlier `main` SHA `5d643f0`. Nine Sprint 86
rows promoted plus `D07` at `VERIFIED-LOCAL`; generated PILOT 77.6% /
`openP0=5` / `criticalNotCI=5` / `READY=NO`. The owner's exact `TAG v1.17.0`
instruction was executed: release commit `3940b4e1fc494d7d98b9bc9da0d81d923c15bb72`,
annotated tag object `96815a1f81825527392f2a912ef42e0afe78074d` peeled to that same commit,
and release `https://github.com/dmuhoro/EasyTutor/releases/tag/v1.17.0` verified on the
remote. The published tag is not moved. The owner's exact `TAG v1.18.0` instruction was executed on `main` `7f21700fe7fd4c541b4ad40728777335165405b7`: annotated tag object `a6d356599b8857666a9899f2d24ca44ddde9fce2` peeled to that SHA, and release `https://github.com/dmuhoro/EasyTutor/releases/tag/v1.18.0` verified as non-draft, non-prerelease.

> **Historical-reference note (Sprint 101, 2026-11-30):** the `98d6bac`, `7e2838d`, `1bab683`
> and `7f21700` figures above predate the release-close-out docs merges. The first docs bind
> (PR #111) merged at `03a44ca28d5ebf0eb333377cf2721aad51d955f0` and the second (PR #112) at
> `e4e548a449b9bbe9599d98ffe245e6dae4bc7f0e`. The `v1.18.0` tag remains on the product SHA
> `7f21700fe7fd4c541b4ad40728777335165405b7`. These are historical SHAs pinned to exact
> observed runs; none is a claim about a later `main` SHA.

| Area | State | Evidence |
|---|---|---|
| Sprint 101 final preview APK | **REBUILT AFTER APP CODE; NO ROW PROMOTED** — signed `preview` build `2bc96cd4-60fb-4f7b-ab50-7881785d29af` from clean `main` `71b388f` (green CI `46294311104`), replacing the pre-C13 `cf7a5ffe…` artefact. Direct link, 111,927,323 bytes and SHA-256 in `README.md`; HTTP 200. EAS reported `appVersion 1.0.0` (remote source) while the source version was 1.18.0 at build time; the current source version is 1.19.0. Config-name proof: public URL 1, anon key 1, `STITCH_API_KEY` 0; no value printed. No device walk, release, tag or promotion. | `docs/evidence/S101-final-apk.md` |
| Sprint 101 release preparation — 1.18.0 | **SUPERSEDED BY THE v1.18.0 RELEASE** — the version bump in `package.json`, `package-lock.json` and `app.json` is now the published `v1.18.0` source version. `v1.17.0` stays the untouched tagged baseline on `3940b4e`; no APK was rebuilt or readiness row promoted for the release. | `docs/evidence/S101-release-prep-v1.18.0.md`, `docs/evidence/S101-v1.18.0-release-closeout.md` |
| Sprint 101 release close-out — v1.18.0 | **RELEASED, POST-DOCS PROOF BOUND** — owner's exact `TAG v1.18.0` instruction executed on `main` `7f21700fe7fd4c541b4ad40728777335165405b7`; annotated tag object `a6d356599b8857666a9899f2d24ca44ddde9fce2` peeled to that SHA; GitHub release `https://github.com/dmuhoro/EasyTutor/releases/tag/v1.18.0` verified non-draft and non-prerelease. `v1.17.0` was not moved. Pre-docs proof: CI `46298742225` success on the tag SHA and deployment `dpl_FQEUFjNzYzxzqpgCugZdXTKHtwc5` READY. Post-docs proof: merge SHA `03a44ca28d5ebf0eb333377cf2721aad51d955f0`, CI `46445438455` success, deployment `dpl_2SWNsFDwWTNhFHE6W418KqfFsYMR` READY with HTTP `200`. Terminal re-verification: merge SHA `e4e548a449b9bbe9599d98ffe245e6dae4bc7f0e`, CI `46448632147` success, deployment `dpl_4yPp4uxCMYvSBWZrABYC7rqu8Fc8` READY with HTTP `200`; tag refs unchanged. | `docs/evidence/S101-v1.18.0-release-closeout.md` |
| Sprint 101 integration — v1.17.0 into main | **MERGED, CI GREEN; NO ROW PROMOTED** — resolved five doc/config conflicts from the measured merged suite (129 files / 690 tests). German track and S101 W1–W3 gates co-exist. Green `main` run `46292889285` on `485bd79`; v1.17.0 stays the tagged baseline. No APK rebuilt, no device/hosted AI proof. | `docs/evidence/S101-promotion-ci-deployment.md`, `CHANGELOG.md` |
| Sprint 101 hosted migration verification | **VERIFIED ON PRODUCTION SCHEMA** — migration history includes `20261129`; a read-only hosted query observed `uq_learning_retention_natural_key` = `UNIQUE (user_id, subject_id, topic_id, subtopic_id, level)` with RLS enabled. No write, token, credential or learner datum used. No authenticated governed-write smoke was run. | `docs/evidence/S101-hosted-supabase-migration.md` |
| Sprint 101 production deployment | **OBSERVED READY** — `dpl_5dPmRBZnhTEfAXfuhKqPsH8Niq5y` (`485bd79`), `dpl_7L3nxSvJTSUv7YRLeUchHw97y3YK` (`71b388f`), `dpl_AYXTdqf9gCimoLEgm3VwnaDQsNPp` (`1bab683`), `dpl_FQEUFjNzYzxzqpgCugZdXTKHtwc5` (`7f21700`, the `v1.18.0` tag SHA) `dpl_2SWNsFDwWTNhFHE6W418KqfFsYMR` (`03a44ca`, first docs merge) and `dpl_4yPp4uxCMYvSBWZrABYC7rqu8Fc8` (`e4e548a`, second docs merge) are production `READY`, aliased to `easytutor-ten.vercel.app`; HTTP `200` on `/` and `/login` for earlier SHAs and on `/` for `7f21700`, `03a44ca` and `e4e548a`. No browser Lighthouse/device proof. | `docs/evidence/S101-promotion-ci-deployment.md`, `docs/evidence/S101-v1.18.0-release-closeout.md` |
| Sprint 101 owner-gated expansion triage | **NOT EXECUTED BY DESIGN** — no 100-card generation, DW/Goethe import, KINAP registration, hosted AI live call or reminder toggle was shipped. Each needs provenance, licence, human review, device or live-rail proof before a new spec-driven layer can exist. | `docs/evidence/S101-owner-task-triage.md` |
| Sprint 101 Layer A — staged German content generation | **ENGINEERING DONE, PROMOTION BLOCKED** — owner selected A. ADR-012 spec, 120-concept seed, pinned `gemma2:2b` generator and a staged `COMMUNITY`/`UNREVIEWED` 120-card candidate under `docs/evidence/`. Pinned parameters; 13/120 cards changed across runs, so model text is not claimed byte-reproducible. Fail-closed on single-token output; negative control made the test exit 1 before restore. Authoritative schema + four red controls green; drill still imports only the original 12-card pack. Daniel's accuracy review and a separate version/tag/release remain owner gates; no OFFICIAL claim. | `docs/adr/ADR-012-language-content-generation.md`, `docs/evidence/S101-A-language-content-staging.md` |
| Sprint 101 Layers B/C/D | **LAYER B CORRECTED + REPLACEMENT SEMANTICS PROVEN, IMPORT BLOCKED** — B: RAG validator, chunker and importer implemented (`src/rag/documentProcessor.ts`, `scripts/rag/import-documents.mjs`, `scripts/rag/governedImporter.ts`, `tests/rag/documentImport.test.ts`). The importer routes through the shipped `storeChunks` ingestion path; ids are deterministic UUIDs, import metadata lives in JSONB `metadata`, and every import is USER_PRIVATE with `--license-confirmed` required. Changed-content replacement is now implemented as an explicit opt-in path (`replaceDocumentPlan` + `Database.governedDeleteDocumentChunks`, ADR-013 Proposed): new chunks are written first, stale ids are deleted only after every write succeeds, unscoped deletes are refused and batches are capped at 100; the default upsert path is unchanged. Red control against the current import path: 1 failed (expected 1 row, got 4 — 3 stale + 1 new). Green: `tests/rag/documentReplacement.test.ts` 16/16; full suite 132 files / 738 tests. Real stack: `supabase db reset --no-seed` exit 0; RLS matrix `rows=251 pass=251 fail=0` with owner/cross-owner scoped-delete assertions; unhardened negative control still reproduces the defect (`pass=73 fail=178`). No licence-cleared documents supplied, `docs/rag-sources/` empty, no import performed. C: no attached device or Apple team. D: no AI provider credential in local env. No simulated proof was created for any layer. | `docs/adr/ADR-013-document-replacement-semantics.md`, `docs/evidence/S101-B-rag-import-staging.md`, `docs/evidence/S101-A-language-content-staging.md` |

| Sprint 101 W3 capacity model | **FAIL-CLOSED GATE RED; NO ROW PROMOTED** — `scripts/ops/capacity_model.mjs` reads versioned provenance (200 calls/user/day + 1000 tokens from `DEC-05.md`, 200,000 tokens/day from `daniel-D07.md`) and refuses to pass while D16 is unsigned. Real `--learners 100` run exits 1: demand 20,000,000/day, shortfall 19,800,000/day. Pure integer helpers proved with four fixture tests (green at 1 learner, red at 10). `capacity:check` stays out of blocking CI; `GT-18`/`E16-T1` remain UNPROMOTED. Exact ratchet strengthened to 125 files / 664 tests. | `docs/evidence/S101-capacity-model-red.md` |
| Sprint 101 W2 state coverage + mobile Lighthouse | **GATES LANDED, REAL MOBILE SCORE RED; NO ROW PROMOTED** — `tests/design/states.test.ts` maps all nine state-bearing Stitch entries to exact handlers in shipped files; a loose matcher was rejected as a false gate and the exact-match red control was observed. Mobile Lighthouse preset added with D12 floor 60 from versioned provenance and median-of-3; fixture controls green (7 tests), real local run RED (`/` 45, `/login` 45), desktop unchanged and also locally below its 80 floor (72/78). No floor lowered; the gate stays out of blocking CI. `GT-24`/`E15-T2`/`E15-T3` remain UNPROMOTED. Exact ratchet strengthened to 124 files / 660 tests. | `docs/evidence/S101-state-coverage-and-mobile-lighthouse.md` |
| Sprint 101 W1 Socratic wiring + diagram scope | **C13 WIRED AT REAL BOUNDARY; NO ROW PROMOTED** — the tutor session surface no longer hardcodes `isSocratic: false`; a labelled toggle from the existing `bc` locale key feeds the same `buildSystemPrompt` call whose output reaches `askTutor`. Fail-closed default off. `tests/flows/tutorSession.test.ts` was red on the old literal and green after the fix (3 tests), with the study screen's `Teach & Quiz` wiring preserved. `C16`/`GT-22` recorded as NOT IN SCOPE with grep proof and left `MISSING` — no fake diagram primitive. Exact ratchet strengthened to 122 files / 649 tests. No live AI call, device walk, visual-parity claim or APK rebuild in this change. | `docs/evidence/S101-socratic-wiring-and-diagram-scope.md` |
| Sprint 101 plan | **SPEC ONLY; NO PROMOTION** — `sprints/sprint_101_pilot_to_90.md` records the owner-only blockers, the CI-provable implementation queue (Socratic, state-variant gate, mobile Lighthouse, capacity model, UI breadth), the APK-after-code rule, staging verification and the promotion/release gate. 90% is explicitly not reachable without owner rows; no score is estimated. | `sprints/sprint_101_pilot_to_90.md` |
| Sprint 100 final preview APK | **PUBLISHED AFTER UI MERGE; NO ROW PROMOTED** — build `cf7a5ffe-9c6b-4705-bf32-3250f57750e1` from `main` `98d6bac` (after PRs #99/#100), direct download link and SHA-256 recorded in its evidence file (superseded in `README.md` by the Sprint 101 build); 111,885,479 bytes, HTTP 200. EAS log proved the two config names, and a name-only value lookup found each public value inlined once and `STITCH_API_KEY` absent. Green PR-head runs `46267087977` / `46268420560`; green `main` run `46268874832` after rerunning a runner port-54322 collision (no assertion weakened). Supersedes APK `093a6494`. No device walk, no release/tag, no hosted smoke run. | `docs/evidence/S100-final-apk.md` |
| Sprint 101 L6 — docs and release | **RELEASED** — version bumped to 1.17.0 in `package.json`, `package-lock.json` and `app.json`; README quality gates and named German proof commands updated; CHANGELOG `[1.17.0]` entry and STATUS current gate recorded. Inherits the full local gate; annotated tag and GitHub release verified on the remote. No CI URL or merged-SHA promotion claimed for this branch. | `docs/evidence/S101-L6-release.md` |
| Sprint 101 L5 — native reminders | **BLOCKED (device + owner)** — no notification package, toggle, permission prompt, schedule or delivery receipt in shipped source; no stub or capability claim added. Owner must supply a device proof and approve reminder copy/cadence/opt-out in a new spec before a separate implementation layer. | `docs/evidence/S101-L5-reminders-blocked.md` |
| Sprint 101 L4 — optional German AI explanation | **LOCAL-GREEN** — opt-in button appears only after a check; one `executeWithReliability` call with grounded prompt and pack-note fallback; every refusal returns `grammarNote` with an explicit source/code, no raw provider detail; successful answers labelled by the actual rail. Two red controls observed (fail-open fallback, hidden source label). Fresh local gate: typecheck 0, lint 0 errors, 125 files / 672 tests, boundaries 0 violations, i18n 87 screens, no-raw-hex 329 files, QA all systems verified, web export, entry gzip 447,244 / 450,000 B, login 676,800 / 733,000 B, e2e 5/5. Hosted-model live call remains owner/setup-blocked; no CI URL or release claimed. | `docs/evidence/S101-L4-optional-german-ai-explanation.md` |
| Sprint 101 L3 — lazy German drill | **LOCAL-GREEN** — lazy `/language/drill` route and real screen for all three pack exercise types; Home quick action; due reviews from the one SRS engine; explicit queued-sync state; `de-DE` speech request with labelled text fallback; tutor handoff consumed as an editable composer draft, not a citation. Three red controls observed (prefill removed, wrong voice language, Home action removed). Fresh local gate: typecheck 0, lint 0 errors, 124 files / 666 tests, boundaries 0 violations, i18n 87 screens, no-raw-hex 328 files, QA all systems verified, web export, entry gzip 447,154 / 450,000 B, login 676,431 / 733,000 B, e2e 5/5 against real local Supabase. No offline voice, hosted AI, device proof, CI URL or release claimed; reminders remain blocked. | `docs/evidence/S101-L3-lazy-german-drill.md` |
| Sprint 101 L2 — governed German daily review | **LOCAL-GREEN** — local-first lexeme review adapter reuses the shipped SRS engine and one retention table; queued writes drain through `Database.governedWrite`; idempotent natural-key migration applied with `supabase db reset --no-seed`; RLS matrix 247/247 with red control. Fresh local gate: typecheck 0, lint 0 errors, 123 files / 659 tests, boundaries 0 violations, QA all systems verified, web export, entry gzip 446,877 / 450,000 B, login 674,662 / 733,000 B. Hosted sync, device proof, CI URL and release not claimed. | `docs/evidence/S101-L2-governed-daily-review.md` |
| Sprint 101 L1 — German subject and validated pack | **LOCAL-GREEN** — `sd-german` self-directed subject, five CEFR topics, validated COMMUNITY pack with 12 deterministic exercises on the real browser runtime path. Fresh local gate: typecheck 0, lint 0 errors, 122 files / 653 tests, boundaries 0 violations, QA all systems verified, web export OK, entry gzip 446,877 / 450,000 B, login route 674,662 / 733,000 B. OFFICIAL-provenance red control observed failing before green. No CI URL, device proof or release claimed. | `docs/evidence/S101-L1-language-pack.md` |
| Sprint 101 German daily-learning track | **SPEC + ADR + BLUEPRINT TRIAGE; NO CODE, NO GATE RUN, NO ROW PROMOTED** — new isolated worktree `feat/daily-german-learning` off verified `main` `98d6bac`. Owner chose German as a learnable subject + pack (not a UI locale), staged daily loop + reminders, and pack + optional AI explanation. External blueprint premises were rejected against source: no German data exists; `data/curriculum/` is absent; `expo-speech` and a spaced-repetition engine/streak fields already ship; a second SRS or streak table would create divergent progress; a `de` locale alone or a `LANGUAGES` entry would be a false capability. ADR-011 selects `self_directed` → `knowledge_explorer`, one retention engine with governed writes, DRAFT/COMMUNITY provenance, grounded quiz refusal, and reminders deferred as device/owner-blocked. `node_modules` absent, so no gate was run and no CI/green claim is made. | `sprints/sprint_101_german_daily_learning_spec.md`, `docs/adr/ADR-011-german-language-track.md`, `docs/evidence/S101-blueprint-triage.md` |
| Sprint 100 Stitch coverage ledger | **HONEST MAPPING GATE; NO ROW PROMOTED** — replaced the rejected manifest-parity idea with `docs/design/stitch/coverage.json`: all 35 references classified 17 `WIRED-LIVE` / 18 `WIRED-PARTIAL` / 0 `UNWIRED` / 0 `DEAD`, each with a real product target where claimed. `tests/design/stitchCoverage.test.ts` fails on a missing/unknown slug, missing target, archived/reference-tree target, undeclared status, empty note or an unwired entry claiming a live target. Five observed red controls and one green control recorded; stale coverage table in the Stitch README corrected. Exact test ratchet strengthened to 121 files / 646 tests. No visual-parity claim and no readiness promotion (`C35` still needs its full acceptance evidence). | `docs/evidence/S100-stitch-coverage-red-green.md`, `docs/design/stitch/coverage.json` |
| Sprint 100 Stitch check-email screen | **WIRED TO REAL SIGN-UP; NO ROW PROMOTED** — added `app/(auth)/check-email.tsx` + `screens/auth/check-email.tsx` from the Stitch reference using shipped primitives and tokens only. Successful sign-up now routes to it instead of leaving the learner on a form that can look signed in while unconfirmed. Route smoke count 42→43, named critical route added, and a source-level wiring assertion added; red controls observed for the missing route and for removed wiring, green after restore. First PR-head CI run `46265343534` failed the unchanged 450,000 B gzip entry budget by 349 B; the login screen was moved into the existing lazy-route pattern (no budget raised), taking local gzip to 446,877 B. Exact test ratchet strengthened to 120 files / 641 tests. No visual-parity claim, no email sent, no APK rebuild from this change. | `docs/evidence/S100-check-email-screen-red-green.md` |
| Sprint 100 Stitch UI + staging smoke | **SPEC + CORRECTED EXECUTIVE PROMPT; NO CODE OR PROMOTION YET** — owner supplied staging ref `iatzrqsjgtqamtdkxnuq` and URL, with **no** Supabase token and no permission widening. `supabase projects list` still shows only production and `gh secret list` shows no staging secrets, so any smoke gate is expected to fail closed until Daniel sets them. The inherited Claude prompt is corrected in `docs/handoffs/EXECUTIVE_PROMPT_S100.md`: current `main` `7e2838d`, APK `093a6494` predates the UI and is superseded, `staging-smoke.yml` is a deliverable (it did not exist), capacity check stays red but out of blocking CI, Lighthouse floor 60 is never lowered, no GitHub release/tag without exact owner commands, and the **final APK is rebuilt after the UI lands**. Owner also asked to wire the 35 Stitch screens and ship them in the latest version; no visual-parity or device claim is made. | `sprints/sprint_100_stitch_ui_and_staging_smoke.md`, `docs/handoffs/EXECUTIVE_PROMPT_S100.md` |
| Sprint 100 staging smoke gate | **WORKFLOW + FAIL-CLOSED SCRIPT; NO REAL RUN, NO ROW PROMOTED** — added `.github/workflows/staging-smoke.yml` (`workflow_dispatch`) and `scripts/smoke/cloud.mjs`, which prints only status codes/timings/config-name counts. It checks schema reachability, test-user auth, an RLS read with the learner token and staging web reachability; it calls no paid AI rail and uses no Supabase token. Two observed red controls (missing config names; injected 404) exit 1 and one labelled-fixture green control exits 0. `gh secret list` shows no staging secrets yet, so a real run is expected to fail closed until Daniel sets them; no `run:` URL and no row promotion is claimed. | `docs/evidence/S100-staging-smoke-red-green.md` |
| Sprint 99 unlock layers | **SPEC + HANDOFF + WEB-DOWNLOADABLE PREVIEW APK; NO ROW PROMOTED** — four layers defined: owner unblocks (`C45`/`D03`, `D10`, `D05`, `D02` policy, `D16`), agent implementation, APK + web download, release. Re-read the constitution and re-probed: `organizations_read` 403, no `gcloud`, no live user, no device attached (`adb devices` empty). The downloaded Stitch manifest has 35 reference screens, most unwired, so a manifest-parity coverage test would be a false gate and was not written. `.easignore` now excludes native build outputs (417 MB → 108 MB archive) and no longer re-includes `.env.local`, which holds a `STITCH_API_KEY`. First build succeeded but had no preview env vars and would fail closed in `lib/supabase.ts`; only the two public config names were set in EAS preview (values never printed), then build `093a6494` finished with both values inlined and no Stitch key in the bundle. Public APK link and SHA-256 are in `README.md`. This is a preview, not a store release or the `v1.17.0` tag; no device walk and no promotion. | `sprints/sprint_99_unlock_layers.md`, `docs/handoffs/CLAUDE_EXECUTION_DIRECTIVE.md`, `docs/evidence/S99-apk-web-download.md` |
| Sprint 98 critical-row re-probe | **STILL BLOCKED — NO ROW PROMOTED** — re-probed all five remaining PILOT critical rows. `organizations_read` still 403 and only the production Supabase project exists (`C45`/`D03`); `gcloud` absent and no targeted auth-config write exists (`D10`); no live signed-in user or service-role path for the app-path AI call (`D05`); `D02` is honestly `VERIFIED-LOCAL` because CI cannot observe hosted state. EAS is authenticated, but the first preview build failed on `--output` and the cloud retry was killed after a 1,800 s client timeout while uploading a 417 MB archive; the newest finished EAS build is from 2026-09-15, so no current APK or device proof exists. Missing acceptance targets were assessed and not faked: the Socratic helper is orphaned, diagram primitives do not exist, the capacity model would expose a real shortfall rather than pass, and mobile Lighthouse has no preset or baseline. | `sprints/sprint_98_critical_rows_reprobe.md`, `docs/evidence/S98-critical-rows-reprobe.md` |
| Sprint 97 CI-provable register rows | **VERIFIED IN CI (2 rows promoted; blanket promotion refused)** — `proof_migration_chain.sh` exited 0 despite `FAILED_COUNT=1`, so it was a false gate; it now fails closed and is documented as a diagnostic only. The real gate, `supabase db reset --no-seed`, was red with an invalid migration and green on the committed tree, and passed on green PR-head run `46238486580` and green `main` run `46238807176`. `C46` is now `VERIFIED-IN-CI` (PILOT `criticalNotCI` 6→5); `E15-T1` is now `VERIFIED-IN-CI` on the CI-executed authenticated axe gate (WORLD-CLASS open P0 4→3). `E2-T4` stays `VERIFIED-LOCAL` because its trace-upload step is conditional and was not exercised on a green run. The other 45 non-CI rows were **not** promoted: hosted/owner rows are not CI-observable, several acceptance commands point to files that do not exist, and F-row `readiness:check` is too weak to prove capability. Green head `46238486580` / green `main` `46238807176`. | `sprints/sprint_97_ci_provable_rows.md`, `docs/evidence/S97-migration-chain-red-green.md` |
| Sprint 96 core-loop Stitch tokens | **VERIFIED IN CI** — the live quiz engine used off-palette blue `#4f7cff` where the downloaded Stitch dark-quiz spec uses `#4edea3` (already `brand-300` in the token mirror). Real-route test red then green; teal fills carry ink labels and white cards use deep teal icons so contrast stays safe. No layout, copy, cap, budget or backend change; README updated. Green PR-head run `46179825843` and green `main` run `46180196822`. No row promoted. | `sprints/sprint_96_core_loop_stitch_tokens.md`, `docs/evidence/S96-core-loop-stitch-tokens.md` |
| Sprint 95 tutor offline honesty | **VERIFIED IN CI** — the real tutor route reused the study tab's "messages will send when you reconnect" banner while disabling input and keeping no queue; it now uses the existing honest connection message, with no new bundle weight (CI entry 449,985 B of gzip against 450,000 B; the gate was not raised). Real-route test red then green; study tab copy and behaviour byte-identical; README updated. Green PR-head run `46171875879` and green `main` run `46172287545`. No row promoted. | `sprints/sprint_95_tutor_offline_honesty.md`, `docs/evidence/S95-tutor-offline-honesty.md` |
| Sprint 94 daily-limit refusal | **VERIFIED IN CI** — the proxy's 429 daily cap was discarded by the client, retried against the capped RPC, then shown as an assistant answer. Real boundary now throws a typed non-retryable refusal (`DAILY_LIMIT`, one proxy call), propagates the code, and the real route shows an honest state with an offline-practice handoff and no fabricated answer/source. Two real-path tests red then green; transient 429/503 retry tests unchanged; README updated. Green PR-head run `46168011369` and green `main` run `46168398065`. No row promoted. | `sprints/sprint_94_daily_limit_honest_state.md`, `docs/evidence/S94-daily-limit-honest-state.md` |
| Sprint 93 tutor back affordance | **VERIFIED IN CI** — the real `/tutor/session` route had no visible way back because the root stack hides native headers; added a 44×44 accessible control using the existing `t('back')` key. Real-route test red (undefined) then green; cited-answer and not-in-notes tests unchanged; README updated. Green PR-head run `46165299017` and green `main` run `46165672554`. No row promoted. | `sprints/sprint_93_tutor_back_affordance.md`, `docs/evidence/S93-tutor-back-affordance.md` |
| Sprint 92 Stitch audit + tutor handoff | **VERIFIED IN CI** — all 37 incoming Stitch folders audited: 35 screen exports are byte-identical or whitespace-only versus tracked designs, two new theme specs already match runtime tokens; no downloaded HTML copied. Home "Ask a question" now opens the real `/tutor/session` cited-tutor route instead of the separate study chat tab. Real Home-component test red (`/(tabs)/study`) then green; README updated. Green PR-head run `46163014903` and green `main` run `46163381101`. No row promoted. | `sprints/sprint_92_stitch_incoming_and_tutor_handoff.md`, `docs/evidence/S92-stitch-incoming-audit.md`, `docs/evidence/S92-tutor-handoff-red-green.md` |
| Sprint 91 CI control stabilisation | **VERIFIED IN CI** — the forced-error axe control now matches the shared real banner copy `Using offline defaults.` because CI can take the bounded 5 s boot-deadline path instead of the faster profile-error path; the persisted theme is merged rather than replaced and the route glob is host-independent. Product code and the original axe gate are unchanged; local `e2e:full` 5/5, green PR head `46160249574`, green `main` run `46160621570`. | `docs/evidence/S91-error-banner-contrast.md`, `tests/e2e/coreLoop.demo.spec.ts` |
| Sprint 91 error-banner contrast | **VERIFIED IN CI** — the real-stack axe gate failed twice on serious `color-contrast` in the profile-error banner (white on `#ef4444` 3.76:1; banner text 3.15:1). A new real-path Playwright control forces the signed-in `profiles` fetch to fail, sets dark theme, asserts the actual banner and runs the same axe filter: red on the old classes, green after giving the banner an opaque dark-red surface with light text and a darker `Retry` button. Full local gate green including `npm run e2e:full` 5/5; green PR-head run `46158092925` and green `main` run `46158486280`. No matcher, timeout, cap or threshold changed and no row promoted by this fix. | `sprints/sprint_91_error_banner_contrast.md`, `docs/evidence/S91-error-banner-contrast.md` |
| Sprint 90 owner-row probe | **D10 / D03 / D08 / DEVICE / TAG STILL BLOCKED, NO GATE FILE CREATED** — remote `auth.site_url` is correct but `auth.additional_redirect_urls` still contains only `http://localhost:8081`; Google is enabled remotely. No targeted auth-config write exists and a blanket `config push` would overwrite 19 unrelated settings, so no write was attempted. Only the production Supabase project exists; `organizations_read` is still 403 and no plan/egress field is exposed. No signed APK, `D11` deferred, no tag. The D07 PR's failing-job runs exposed a real serious colour-contrast defect in the profile-error banner; Sprint 91 fixed it with a red/green control, no test was weakened. | `sprints/sprint_90_owner_rows_blocked.md`, `docs/evidence/sprint90-owner-rows-d10-d03-d08.md` |
| Sprint 88 owner-row probe | **INVESTIGATED — D07 LIMITS NOW RECORDED, OTHER OWNER GATES BLOCKED** — Stitch MCP returned `401 API key not valid` (rotation required); Supabase CLI sees one linked project but `organizations_read` returned 403; `SUPABASE_ACCESS_TOKEN` and `SUPABASE_SERVICE_ROLE_KEY` are absent from the agent shell; no signed APK exists after the 12-hour build termination. Stitch is **not** fully wired: the core learner loop and tokens are live, but tutor session is only a deep-link route, desktop/dark/locale/state variants and the untracked TVET export are not wired. Groq MCP can wrap provider calls, but only a custom EasyTutor MCP tool calling the real `ai-proxy` would prove the app path. Owner-supplied Groq limits for `openai/gpt-oss-120b` are recorded in `docs/evidence/daniel-D07.md` and `D07` is promoted only to `VERIFIED-LOCAL`; tier label and app-rail limits remain unclaimed. | `sprints/sprint_88_owner_rows_probe.md`, `docs/evidence/sprint88-owner-row-probe.md`, `docs/evidence/daniel-D07.md`, `sprints/sprint_89_groq_limits_record.md` |
| Sprint 87 bounded first paint | **VERIFIED IN CI** — the third identical `Loading EasyTutor` CI stall triggered Sprint 86 §9. `lib/boot.ts` now accepts an explicit 5 s deadline flag; `app/_layout.tsx` renders the shell on expiry, shows an explicit timeout banner and emits a `WARN` audit event with the pending flags. Two fail-first tests were red before the fix and green after; no test, matcher, timeout, assertion or budget was weakened. Exact ratchet moved to 119 files / 632 tests. Green PR-head run `46131210907`; green `main` run `46131613105` on exact SHA `e14bac0`. No row promoted by this change. | `sprints/sprint_87_boot_deadline.md`, `docs/evidence/S87-boot-deadline.md`, `docs/evidence/S87-red.txt`, `docs/evidence/S87-green.txt` |
| Sprint 86 register sync | **NINE ROWS PROMOTED — PILOT STILL `READY=NO`** — `DEC-01`…`DEC-05`, `D04`, `D09`, `E3-T2` and `E3-T3` moved to `VERIFIED-IN-CI` only on green `main` run `46129002216` and green dispatched flake proof `46129273576`, both pinned to `5d643f0`. The flake gate now strips terminal escapes before applying unchanged matchers, with four coloured red/green controls; no threshold, timeout, matcher, budget or suite ratchet changed. Six PILOT critical rows remain not-CI (`C45`, `C46`, `D02`, `D03`, `D05`, `D10`); four need owner-side staging/credentials/live proof, so no READY claim and no tag. | `docs/evidence/sprint86-register-sync.md`, `docs/evidence/E3-T2-ansi-gate-fix.md`, `docs/evidence/sprint86-e2e-boot-stall.md` |
| Sprint 86 planning layer | **SPEC WRITTEN — NO CODE, NO PROMOTION, NO ROW MOVED** — baseline captured at main `74d002c` / tag `v1.16.7` with 153 valid rows, all four milestones `READY=NO`, and no local product change. Prepared six signable decision proposals (`DEC-01`…`DEC-06`), a command-level staging runbook and a 10-minute pilot observer sheet. `DEC-0N` evidence files and `daniel-D0N.md` remain deliberately absent and Daniel-owned; the agent will not create them. This row is documentation only and does not claim staging, live AI, device proof, decisions or a release. | `sprints/sprint_86_pilot_ready.md`, `docs/evidence/weekend-baseline.md`, `docs/evidence/burndown.md`, `docs/decisions/proposals/`, `docs/runbooks/staging-setup.md`, `docs/pilot/observer-sheet.md` |
| i18n boundary (Sprint 85) | **VERIFIED IN CI — C30/GT-15/E13-T1/E13-T2 PROMOTED** (PR head `1ce1ad7` run `45893123264` attempt 2, main `0c6efb6` run `45894081399` attempt 2, both success) — `npm run check:i18n` now exists as the real boundary and CI step; it scans 82 shipped `.tsx` screens and rejected 457 literals on byte-for-byte `v1.16.6`, 124 further literals after the renderer rule was tightened, and one injected literal in a real screen with hash restored. 584 literal call sites in 37 screens use `t()`; en/sw/fr carry the same 659 keys, with new non-English copy still DRAFT pending Daniel review. Full local gate green: 118 files / 622 tests, typecheck 0, lint 0 errors, entry gzip 449,926 / 450,000 B PASS under a Node 22.13 + CI=true export (first pushed head failed CI at 450,028 B; fixed with short pure-letter keys and value-ordered packs, no budget change), login 675,543 / 733,000 B PASS, smoke 9/9, e2e 4/4, axe 4/4. `C30` / `GT-15` / `E13-T1` / `E13-T2` were promoted only in the separate docs change after both exact pushed green runs above. No DEC file touched. | `docs/evidence/sprint85-i18n-boundary.md`, `sprints/sprint_85_i18n_boundary.md` |
| Design-token boundary (Sprint 84) | **VERIFIED IN CI** (PR head `7a73753`, run `45881056821`; merge `27476da`, main run `45882269703`) — `node scripts/design/check-no-raw-hex.mjs` now exists as the real boundary and a CI step; it scans 319 shipped source files, allows raw hex only in the three token declaration files, and rejected 956 literals on byte-for-byte `v1.16.5` plus one injected literal in a real screen. All 126 pre-existing colours moved into `src/design/legacyPalette.ts` and the Tailwind mirror; no threshold, budget, matcher or test changed. Full local gate green: 118 files / 622 tests, typecheck 0, lint 0 errors, login 670,265 / 733,000 B PASS, smoke 9/9, e2e 4/4, axe 4/4. Both runs required one rerun of `real-stack` after an intermittent boot stall with no assertion failure; the exact same SHA passed on attempt 2. `C36` / `GT-19` / `E14-T1` / `E14-T2` promoted only on that exact head; WORLD-CLASS 31.7 → 37.3 %, all `READY=NO`. No DEC file touched. | `docs/evidence/sprint84-design-token-boundary.md`, `sprints/sprint_84_design_token_boundary.md` |
| Authenticated accessibility gate (Sprint 83) | **VERIFIED IN CI** (PR head `b7f0ec5`, run `45875822495`; merge `9d70889`, main run `45876273379`) — `npm run test:e2e:a11y` now runs the real-stack walkthrough and fails closed on serious/critical axe violations on the authenticated Home. Gate absence was a red control; the first real run exposed 10 genuine serious violations, fixed at the source without disabling a rule. Re-run: 4/4 pass. `C31` and `GT-16` promoted only on that exact run; WORLD-CLASS 29.2 → 31.7 %, other milestones unchanged, all `READY=NO`. `E15-T1` stays open because its `GT-24` dependency needs a Daniel-approved mobile floor. No DEC file touched. | `docs/evidence/sprint83-authenticated-a11y-gate.md`, `sprints/sprint_83_authenticated_a11y_gate.md` |
| Mastery unification (Sprint 82) | **VERIFIED IN CI** (PR head `1502760`, run `45869512081`; merge `9094923`, main run `45870030054`) — `lib/mastery.ts` now delegates band classification and weak-topic detection to the canonical `evaluateMastery` through a percent adapter; numeric band and weak edges unchanged. Sprint 77's CI rejection is attributed to the now-fixed harness route hang. Red control `6 failed / 2 passed` on byte-for-byte `v1.16.3` sources → green `3 files / 8 tests`. `GT-06`, `E11-T1` and `E11-T2` promoted only on that exact run; PILOT 65.6 → 68.3 %, V1-POLYMATH 47.5 → 53.8 %, other milestones unchanged, all `READY=NO`. No DEC file touched. | `docs/evidence/sprint82-mastery-unification.md`, `sprints/sprint_82_mastery_unification.md` |
| Canonical state on Home / You / Math journey (Sprint 81) | **VERIFIED IN CI** (PR head `c437400`, run `45852268904`; merge `dbb40aa`, main run `45852837904`) — one governed hook now feeds the real Home sync chip + confidence, the real YouTab → ProgressTab confidence, and the existing Math journey projection. Weak domain-only acceptance was repointed to four real tests; red control `2 failed / 13 passed` on byte-for-byte `main` sources → green `4 files / 15 tests`. `C22` and `E10-T2` promoted only on that exact run; PILOT 64.1 → 65.6 %, V1-POLYMATH 44.0 → 47.5 %, other milestones unchanged, all `READY=NO`. No DEC file touched; login 668,884 / 733,000 B PASS. | `docs/evidence/sprint81-canonical-screen-consumers.md`, `sprints/sprint_81_canonical_screen_consumers.md`, `hooks/useCanonicalLearnerState.ts` |
| Decision packets for Daniel (Sprint 79) | **HANDED TO OWNER — NOT RATIFIED** — signable packet for `DEC-02`, `DEC-03`, `DEC-04` (+7 points each in V1-POLYMATH and WORLD-CLASS). New DEC-04 proposal; DEC-03's stale login figure corrected to 666,978 / 733,000 B without changing a threshold. The three `docs/evidence/DEC-0X.md` gates remain deliberately red; the agent must not create them. No row promoted, scores unchanged, full local gate green. | `docs/decisions/ratification-packet-2026-11-26.md`, `docs/decisions/DEC-04-pwa-vs-apk-vs-play-store-proposal.md`, `docs/evidence/sprint79-decision-packets.md`, `sprints/sprint_79_decision_packets.md` |
| Real-stack harness route failure (Sprint 80) | **VERIFIED IN CI** (merge head `1ff61f8`, main run `45845182409`; PR head `775eb02`, run `45844555569`) — docs-only PR #53 failed the real-stack job on run `45840295266` because a failed Playwright `route.fetch()` left a browser request pending and boot never settled. Harness now aborts failed fetches and clears routes at teardown; no assertion, timeout or product code changed. Red, fail-fast, green and full-gate controls recorded. | `docs/evidence/sprint80-e2e-harness-route-failure.md`, `sprints/sprint_80_e2e_harness_route_failure.md` |
| C03 + C04 real-screen proof (Sprint 78) | **VERIFIED IN CI** (run `45780554213`, PR #52 head `3130233`) — false `test:auth-flow` acceptance repointed to the real `npm run e2e:full` walkthrough. Two byte-for-byte boundary mutations failed at the expected assertions (`/setup-wizard` URL, then `2 · Your level`); restored source hashes matched; green `3 passed` locally and in the real-stack CI job. No test, timeout, matcher, budget or product behavior changed. C03/C04 promoted to `VERIFIED-IN-CI`; PILOT 62.3 → 64.1 %, other milestones unchanged, all `READY=NO`. | `docs/evidence/C03-C04-real-screen.md`, `docs/evidence/sprint78-ci-proof.md`, `sprints/sprint_78_c03_c04_real_screen.md`, `tests/e2e/coreLoop.demo.spec.ts` |
| E11 bundle-neutral adapter (Sprint 77) | **REJECTED, NO CODE SHIPS** — locally green (`6 failed` red control → `6 passed`; 117 files / 620 tests; login 667,223 / 733,000 B PASS, +245 B), but PR #51 CI run `45775046681` failed the real-stack walkthrough on all three attempts with the app stuck at `Loading EasyTutor` after reload or on the `/study` deep link. Production code restored from `main`; tests archived; suite-count gates restored to 115 / 614; no readiness row promoted. | `docs/evidence/truth-pass-2026-11-26.md`, `docs/evidence/sprint77-e11-red-control.md`, `docs/evidence/sprint77-e11-spike-green.md`, `docs/evidence/sprint77-e11-ci-rejected.md`, `sprints/sprint_77_e11_bundle_neutral_spike.md` |
| Release 1.16.2 (Sprint 76) | **RELEASED** — version bumped in `package.json`, `package-lock.json` (both root fields) and `app.json`; annotated tag `v1.16.2` pushed and verified on the remote. PR #50 green on run `45766558025`; promotion commit `88b8364` green on run `45768023289`; full local gate green with 115 files / 614 tests and login 666,978 / 733,000 B PASS. E7-T2 `VERIFIED-IN-CI`; generated V1-ACADEMIC 53.7 %, other milestones unchanged, all `READY=NO`. | `docs/evidence/2026-11-26-release-1.16.2.md`, `docs/evidence/sprint76-ci-proof.md`, `sprints/sprint_76_curriculum_status_badge.md` |
| Release 1.16.1 (Sprint 75) | **RELEASED** — version bumped in `package.json`, `package-lock.json` (both root fields) and `app.json`; tag `v1.16.1` pushed and verified with `git ls-remote origin refs/tags/v1.16.1`; PR #49 green on run `45754059527`. Nine rows promoted to `VERIFIED-IN-CI` only on exact pushed green runs; GT-21's stale 112/596 run removed. Generated scores: PILOT **62.3 %**, V1-ACADEMIC **51.9 %**, V1-POLYMATH **44.0 %**, WORLD-CLASS **29.2 %**; all `READY=NO`. Full local gate green; login 666,553 / 733,000 B PASS. | `docs/evidence/2026-11-26-release-1.16.1.md`, `docs/evidence/sprint75-ci-proof-promotions.md`, `sprints/sprint_75_ci_proof_and_release.md` |
| Curriculum source status (E7-T2) | **VERIFIED IN CI** (run `45766558025`, PR #50 head `56d96bf`) — the real high-school subject topics screen now shows the bundled pack's `source_status`: DRAFT/COMMUNITY are "not official" and OFFICIAL is shown only from the pack itself; unmatched subjects show no claim. Real-screen red control `2 failed / 1 passed` → green `8 passed`; false prompt-only acceptance repointed; login 666,978 / 733,000 B PASS. Generated V1-ACADEMIC 51.9 → 53.7 %. | `docs/evidence/sprint76-curriculum-status-badge.md`, `docs/evidence/sprint76-ci-proof.md`, `sprints/sprint_76_curriculum_status_badge.md` |
| Private import wiring (C05) | **VERIFIED LOCALLY** — real `importPrivateNotes` test now proves a failed governed write rejects and a partial result is returned unchanged. Green `3 passed`; two red controls (`1 failed / 2 passed` each) for masking the partial result and swallowing the write error; library restored clean. Acceptance repointed off the chunker-only test. | `docs/evidence/C05.md`, `sprints/sprint_74_import_wiring_proof.md` |
| False-acceptance repairs (C23, GT-17) | **VERIFIED LOCALLY** — C23 acceptance repointed from a non-existent file to the real Home screen test, with an empty-state proof (red control `1 failed / 6 passed`, screen restored). GT-17 promoted on the existing token-derived cost test (`>0` hosted, `0` offline); no code changed. Test count unchanged. | `docs/evidence/C23.md`, `docs/evidence/GT-17.md`, `sprints/sprint_73_false_acceptance_repairs.md` |
| AI-proxy auth & daily cap (C11) | **VERIFIED LOCALLY** — new real-handler test proves invalid JWT rejection, authenticated-user cap attribution, 200th/201st call behaviour and fail-closed RPC failure. Green `6 passed`; red control with the cap check removed `1 failed / 5 passed`; handler restored byte-for-byte. Acceptance repointed off the ineffective boundary grep. | `docs/evidence/C11.md`, `sprints/sprint_72_ai_proxy_auth_cap.md` |
| RLS matrix in CI (E5-T3 / GT-11) | **VERIFIED LOCALLY** — new fail-closed `rls-matrix` CI job runs the unhardened negative control (70 pass / 177 fail, exit 1) then all 247 assertions against the committed migration (247/247 PASS). CI-only status withheld until an exact pushed green run. | `docs/evidence/E5-T3.md`, `sprints/sprint_71_rls_ci_gate.md` |
| Semver-safe dependency repair (E5-T2) | **VERIFIED LOCALLY** — `zod` 4.3.6→4.6.7 plus non-major `npm audit fix` (no `--force`): advisories 41→9 (0 critical, 5 high, 4 moderate). Remaining nine are the SDK-major `expo-router`/`expo` chains or no-fix markdown chain. Login 666,553 / 733,000 B PASS after the common-chunk fix. | `docs/evidence/E5-T2.md`, `sprints/sprint_70_semver_dependency_repair.md` |
| Common-chunk Zod removal (Sprint 69) | **VERIFIED LOCALLY** — runtime Zod removed from `lib/schemas.ts` and `lib/ai/reliability.ts` via a type-only structural validator contract; login JS fell from 732,972 B to 666,412 B with the budget unchanged (66,588 B headroom). Red test `1 failed / 7 passed` → `8 passed`; suite was 113 files / 605 tests at that sprint (current count in `AGENTS.md`). GT-10 promoted. | `docs/evidence/sprint69-common-zod-removal.md`, `sprints/sprint_69_common_zod_removal.md` |
| Audit reachability (E5-T1) | **VERIFIED LOCALLY** — all 41 current npm advisories classified by direct app import vs runtime tree vs dev graph; 0 critical, 19 high, 20 moderate, 2 low. Only shipped-source non-major fix is `zod@4.6.7`; `expo-router@58` is major/ratchet-blocked; three advisories have no npm fix. Evidence: `docs/evidence/E5-T1.md`, `sprints/sprint_68_audit_reachability.md`. |
| Hosted AI proxy (D02) | **VERIFIED LOCALLY, CI CANNOT OBSERVE** — new access token has read scopes; `ALLOWED_ORIGINS` set and `ai-proxy` redeployed from local code (ACTIVE v6). Live preflight: both Vercel origins get exact ACAO, `https://evil.example` gets none. Health/live AI rail still unproven (needs a signed-in JWT; D05 open). | `docs/evidence/daniel-D02.md` |
| Actionable Home recommendations (Sprint 67) | **VERIFIED IN CI** — recommended topics on Home are tappable and deep-link to `/(tabs)/study` with the topic and active subject; red real-screen test (`1 failed / 3 passed`) then green (`4 passed`). PR #41 run `45662132473` green 5/5; 112 files / 597 tests, login 732,972 / 733,000 B PASS. | `docs/evidence/sprint67-actionable-recommendations.md`, `sprints/sprint_67_actionable_recommendations.md` |
| Canonical state on You (Sprint 66) | **REJECTED, NO CODE SHIPS** — two real-screen variants passed their new test but breached the unchanged 733,000 B login ratchet (739,863 B / 739,861 B vs baseline 732,974 B). Metro hoists the store into common (+6,864 B) even with lazy `import()`. Reverted; suite remains 112 files / 596 tests. Canonical state still live only on Math journey. | `docs/evidence/sprint66-canonical-you-headroom-rejected.md`, `sprints/sprint_66_canonical_you_rejected.md` |
| Decision ratification layer (Sprint 65) | **BLOCKED BY OWNER, NOT CODE** — the three `next` rows require Daniel (`C45`→`daniel-D03.md`, invalid Supabase token) or a `both` decision (`DEC-02`, `DEC-03`). No gate path was written, so all three stay red. 60 % on V1-POLYMATH/WORLD-CLASS is arithmetically unreachable by agent work alone (+18.40/+41.80 needed vs +10.20/+36.00 maximum remaining agent-owned weight). Proposals and runbook unblock ratification; nothing promoted. | `docs/decisions/DEC-01-pilot-size-proposal.md`, `docs/decisions/DEC-02-curriculum-priority-proposal.md`, `docs/decisions/DEC-03-performance-targets-proposal.md`, `docs/runbooks/staging-provisioning.md`, `docs/evidence/sprint65-decision-proposals.md`, `sprints/sprint_65_decision_ratification.md` |
| Hosted AI proxy CORS (E1) | **DONE at code level** — `OPTIONS`→204, exact `ALLOWED_ORIGINS` reflection, `Vary: Origin`, CORS on every error path; 7/7 real-handler tests. Deployed secret and live call are Daniel's and remain UNPROVEN. | `docs/evidence/E1-cors.md`, `sprints/sprint_36_ai_proxy_cors.md` |
| Readiness closure layer | 53 rows advanced to `VERIFIED-IN-CI` from pushed green run `45573764837` (PR #24); E2-T2 moved from `MISSING` on the pinned-port grep plus green `real-stack` e2e. Rejections included GT-10's stale 241 B headline. Learning-intelligence writes now use `lib/governedIntelligence.ts`; the governance audit fails closed outside the unchanged allowlist, and E6-T1/E6-T2/GT-13 are `VERIFIED-IN-CI` on run `45581486206`. The real exam countdown now reads `profiles.exam_date` through the governed boundary, and C28/GT-04/E9-T1/T2/T3 are `VERIFIED-IN-CI` on run `45587605789`. Mock exams now show a mark-scheme-derived countdown with single fail-closed submission; E8-T2 is `VERIFIED-IN-CI` on run `45594631164`. CI now enforces the production audit and the AGENTS.md suite-count grep; GT-12 is `VERIFIED-IN-CI` on run `45599097582`; GT-21's 110/590 proof was replaced by run `45615298022`, which ran the true `111 files / 593 tests` grep. Home now surfaces real due reviews through `getDueReviews` (C20/GT-14 `VERIFIED-IN-CI` on that run) and real governed recommendations through `getRecommendedTopics` (C21, red-before-green `2 failed / 1 passed` → `3 passed`). The new acceptance file moved the exact count to `112 files / 596 tests`; GT-21 was briefly demoted to `VERIFIED-LOCAL` until pushed CI proved the new grep. C21 and GT-21 are now `VERIFIED-IN-CI` on run `45623624256`. E11 was attempted twice (Sprints 59 and 62) and reverted after every variant breached the unchanged login ratchet; no code from either ships. Scores: PILOT **55.8 %**, V1-ACADEMIC **50.3 %**, V1-POLYMATH **42.3 %**, WORLD-CLASS **24.6 %**; all NOT READY. C03/C04, C05, C11, C22, C30/GT-15, E5-T2, E7-T2, GT-10, GT-06, legacy allowlisted raw access, raw-hex, a11y/mobile Lighthouse, staging, credentials and decisions remain open. E8 learner-facing exam UI is SHIPPED budget-safely (final login 732,972 / 733,000 B PASS). 33 non-critical production advisories remain (0 critical). | `docs/evidence/closure-verified-rows.md`, `docs/evidence/sprint48-shared-wins.md`, `docs/evidence/sprint49-verified-rows.md`, `docs/evidence/sprint50-ci-proof-promotions.md`, `docs/evidence/sprint51-governed-intelligence.md`, `docs/evidence/sprint52-governance-ci-proof.md`, `docs/evidence/sprint53-exam-countdown.md`, `docs/evidence/sprint54-exam-countdown-ci-proof.md`, `docs/evidence/sprint55-exam-timer.md`, `docs/evidence/sprint56-exam-timer-ci-proof.md`, `docs/evidence/sprint57-ci-truth-gates.md`, `docs/evidence/sprint58-ci-truth-gates-proof.md`, `docs/evidence/sprint59-mastery-unification-rejected.md`, `docs/evidence/sprint60-spaced-repetition-surface.md`, `docs/evidence/sprint61-ci-proof-promotions.md`, `docs/evidence/sprint62-mastery-headroom-rejected.md`, `docs/evidence/sprint63-recommendation-surface.md`, `docs/evidence/sprint64-ci-proof-promotions.md`, `sprints/sprint_48_shared_wins.md`, `sprints/sprint_49_canonical_state.md`, `sprints/sprint_50_ci_proof.md`, `sprints/sprint_51_governed_intelligence.md`, `sprints/sprint_52_governance_ci_proof.md`, `sprints/sprint_53_exam_countdown.md`, `sprints/sprint_54_exam_countdown_ci_proof.md`, `sprints/sprint_55_exam_timer.md`, `sprints/sprint_56_exam_timer_ci_proof.md`, `sprints/sprint_57_ci_truth_gates.md`, `sprints/sprint_58_ci_truth_gates_proof.md`, `sprints/sprint_59_mastery_unification.md`, `sprints/sprint_60_spaced_repetition_surface.md`, `sprints/sprint_61_ci_proof.md`, `sprints/sprint_62_mastery_headroom.md`, `sprints/sprint_63_recommendation_surface.md`, `sprints/sprint_64_ci_proof.md` |
| Privacy surface (E4, Sprint 41) | **DONE at code/local-proof level** — real governed DELETE boundary (was an upsert), explicit audit report, consent/export/delete on the real `/settings` route with destructive confirmation; 8 new tests proven red then green, full suite 94 files / 523 tests, login budget 732,862/733,000 B. `VERIFIED-IN-CI` withheld (no PR slot). Daniel-only: legal wording review. | `docs/evidence/E4-privacy-surface.md`, `sprints/sprint_41_e4_privacy_surface.md` |
| Local gates (typecheck, lint, tests, boundaries, AI boundary, build) | GREEN on `perf/lighthouse-80` — typecheck 0, lint 0 errors / 148 warnings, tests **92 files / 515 tests**, imports 423 files, boundaries 0 violations, AI boundary PASS, build exit 0, E2E smoke 9 passed, QA runner all systems verified, `audit:full` exit 0, source guard 450 files, bundle guard 495 files, entry/login budgets PASS. A pre-existing, load-dependent quiz-test timing flake is recorded historically, not hidden; no timeout, assertion or test was changed. | `docs/evidence/2026-11-23-lighthouse-80.md`, `docs/evidence/2026-11-22-truthful-gates.md` |
| Completion Register (R0) | **VERIFIED-IN-CI** (run `45466753816` on `bc4e0fc`, merged to `main` as `cc7b4be`). Current scores PILOT **20.0 %**, V1-ACADEMIC 5.2 %, V1-POLYMATH 14.4 %, WORLD-CLASS 10.5 % — all NOT READY. E1 rows consolidated here on executed 7/7 proof; CI re-verification pending on the pushed head. | `docs/READINESS.md`, `docs/evidence/E1-register-consolidation.md`, `docs/evidence/execution-progress.md` |
| E2 real-stack CI (Sprint 38) | **PARTIAL** — API port pinned to 54331, start/reset/build locally green (40 migrations), `real-stack` CI job added with trace upload. `npm run e2e:full` still fails 1/2 on the stale `Flagship Module` assertion (`tests/e2e/coreLoop.demo.spec.ts:193`), which contradicts the intentional post-onboarding redirect to Home. Not weakened; job fails closed. Docker-layer cache open. | `docs/evidence/E2-real-stack-ci.md`, `sprints/sprint_38_e2_real_stack_ci.md` |
| E2 real-stack CI (Sprint 38) | **DONE at code/local-proof level** — API port pinned to 54331, exact acceptance green (start 0, db reset 40 migrations, build 0, `e2e:full` 3 passed), fail-closed `real-stack` CI job with trace upload. Two unreachable harness literals corrected with named justification; no timeout or assertion count changed. `VERIFIED-IN-CI` withheld (no PR slot); Docker-layer cache open. | `docs/evidence/E2-real-stack-ci.md`, `sprints/sprint_38_e2_real_stack_ci.md` |
| Citation excerpt-on-tap (P2 decision) | **DONE at component/gate level** — shared `ChatBubble` chips reveal the retrieved excerpt on tap and collapse on re-tap; chips with no excerpt are inert (no false affordance). Three new tests proven to fail without the fix. Study tab's existing excerpt sheet retained; the wired tutor session now passes real retrieved citations (Sprint 29). Live device E2E **NOT claimed**. | `docs/evidence/citation-excerpt-on-tap.md`, `docs/evidence/2026-11-22-core-loop-truth.md` |
| Answer-source label (Sprint 25) | **DONE at code/gate level** — every learner-facing AI answer shows the rail that actually answered (hosted / on-device / saved / placeholder / offline); cached, queued, offline and queued-retry answers carry their own truthful source; unknown or missing source fails closed to "source unavailable". Live cloud / real-device E2E **NOT claimed**. | `docs/evidence/sprint25-answer-source-label.md` |
| Single AI provider selector (M1 T2/T3) | **DONE** — one pure selector resolves hosted proxy → opt-in/reachable Ollama → offline; every live call path uses it, reports the rail actually used, and never switches rails after failure. Network-edge-only proofs cover JWT auth, bounded 429/5xx retries, offline queue, Ollama opt-in and breaker open/recover. | `docs/evidence/m1-t2-provider-truth.md`, `docs/evidence/m1-t3-boundary-proof.md`, ADR-010 |
| Governed retrieval + citation integrity (M1 T4/T5) | **DONE** — retrieval RPCs and chapter reads go through `src/infrastructure/database` with resolved portal and authenticated owner; two-user isolation and refused reads are proven. Answers credit only exact rendered markers from retrieved sources. | `docs/evidence/m1-t4-governed-retrieval.md`, `docs/evidence/m1-t5-citation-integrity.md` |
| Mathematics full-chain coverage (M1 T8) | **DONE** — 12-case full-chain test restored on the current authenticated store API alongside the untouched Sprint 23 evidence suite (23 tests across both files). | `docs/evidence/m1-t8-math-fullchain.md` |
| Authenticated Mathematics evidence flow (Sprint 23) | **DONE at store/route level** — `/math-journey` derives evidence from the signed-in learner and a real diagnostic answer, syncs through the ownership-checking Supabase writer, rejects duplicate submissions, rehydrates per learner, and renders the canonical projection with sync/error state. Live cloud / physical-device / browser E2E **NOT claimed**. | `docs/evidence/sprint23-math-authenticated-evidence.md` |
| W1-5 browser demo (390px, real local Supabase) | **PARTIAL** — `npm run e2e:full` 3/3 (sign-up, 7-step wizard + RLS profile row + reload, deep link). Cited answer / quiz / weak-spot / import / browser offline **NOT DONE** — see gaps | `docs/evidence/wave1-5-demo.md` |
| GitHub Actions CI | GREEN on main after PR #3 merge (fix/truth-pass → main) | `docs/evidence/sprint21-stitch-ui.md`, CI run 44390589166 |
| Phase 1 core loop (T0–T6) | **DONE at code/protocol level** — T0/T1/T2/T3/T4/T5/T6; Google OAuth round-trip still manual (no provider credentials) | `sprints/sprint_18_phase1_core_loop.md` + W1-2/W1-4 evidence |
| Phase 2 World-Class UI | **NOT ACCEPTED** — acceptance NOT MET, but the old "all seven screens unwired dead code" claim is **false**: 35/40 screens were wired at the prior audit. Settings, Library, Progress and Setup now have code-level wiring; Library private-note import uses the governed service and Setup goal persists locally. Remaining requirements include desktop-only visual compositions/pixel parity, broader device/browser acceptance, and other design-reference gaps. | `docs/evidence/phase2-premise-audit.md`, `docs/evidence/sprint102-kilo-report-verification.md`, `docs/COMPLETION_TRACKER.md` |
| Core-loop truth on wired routes (G-01/G-02) | **DONE at route/gate level** — `/practice` generates questions through the governed hook and writes score/wrong answers through the portal; `/tutor/session` retrieves private notes, cites only exact rendered markers, fails closed with an honest "not in notes" state, and always shows the composer. New route-level tests proven to fail against the pre-fix screens (3/3 and 2/2). Live browser/device proof **NOT claimed**. | `sprints/sprint_29_core_loop_truth.md`, `docs/evidence/2026-11-22-core-loop-truth.md` |
| Truthful gates (G-03/G-04/G-05) | **DONE at gate level** — locale coverage walks `app/` + `screens/` and all seven setup keys resolve in en/sw/fr; `audit:full` exits non-zero on any failed verification while still writing its report and treats outdated/npm-audit as explicit diagnostics; secret/public-env guards cover shipped source, tooling directories and the exported bundle in CI, with Groq/Google/OpenAI patterns. Every new gate was proven to reject what the old one missed. | `sprints/sprint_30_truthful_gates.md`, `docs/evidence/2026-11-22-truthful-gates.md` |
| Cross-device reality (G-15/G-16) | **G-15 DONE at code/browser-check level; G-16 remains harness-only** — native portrait vs web `any` orientation, token-driven centred desktop shell (80 px rail + 1080 px content cap), real `/practice` and `/tutor/session` route wrappers, shell unit tests, and desktop browser hover/focus/overflow checks on the auth surface. No dedicated desktop-only composition or pixel-parity claim. `qa:live-preflight` reported four BLOCKED prerequisites and 10 UNPROVEN flows; on 2026-11-24 a device is attached so `android-device` is READY and three remain BLOCKED. Physical-device and live-network proof **NOT claimed**. | `sprints/sprint_31_cross_device.md`, `docs/evidence/sprint103-g15-desktop-verification.md`, `docs/evidence/2026-11-22-cross-device.md`, `docs/evidence/live-proof-pack.md`, `docs/evidence/2026-11-24-verification-and-secret-boundaries.md` |
| Desktop Lighthouse ≥ 80 (G-17, desktop decision 2026-11-23) | **MET on the real local export** — three consecutive desktop-preset runs: `/` 89/92/91 and `/login` 91/92/91, TBT 180–220 ms. `npm run perf:lighthouse` is now fail-closed at 80 (observed rejecting both routes with `--min-score 100`, exit 1; default exits 0). Achieved by idle-scheduling non-critical startup/home sync work and not mounting the tab home screen for an unauthenticated visitor being redirected to `/login`. No budget, timeout or threshold changed. **Vercel browser production is NOT MET on this host** (`/` 65→71, `/login` 74→66; TBT 520–760 ms under load 3.58–6.20); this is recorded, not claimed as a pass. A 2026-11-24 local-export run also **failed closed** (`/` 72, `/login` 67; TBT 490/650 ms, load 5.83) — the gate rejects rather than silently passes; no threshold was changed. **Mobile preset remains NOT MET** (`/` 45, `/login` 46). | `sprints/sprint_33_lighthouse_80.md`, `docs/evidence/2026-11-23-lighthouse-80.md`, `docs/evidence/2026-11-23-vercel-access-and-live-proof.md`, `docs/evidence/2026-11-24-verification-and-secret-boundaries.md` |
| One-session live-proof pack (G-10…G-14) | **PACK DELIVERED — most live proof BLOCKED** — Vercel HTTP and browser access achieved with a fresh OIDC token plus a temporary, reverted Trusted Sources rule; production browser Lighthouse measured below target and not claimed as pass. Still blocked: Supabase CLI re-login/name-only `GROQ_API_KEY` check, remote test user, Google OAuth round-trip, staging/production migrations and Auth URL settings. The Android device `49IZ6DJ7SONNQOBE` (Redmi 25078RA3EA, Android 16) is now attached and `qa:live-preflight` reports `android-device` **READY**, but no app is installed and no live flow is proven. Preflight now marks three prerequisites BLOCKED and ten flows UNPROVEN; `--require-ready` exits 1. No secret value or live result claimed. | `docs/evidence/live-proof-pack.md`, `docs/evidence/2026-11-23-vercel-access-and-live-proof.md`, `docs/evidence/2026-11-24-verification-and-secret-boundaries.md`, `sprints/sprint_32_live_proof_pack.md` |
| Design system | Implementation exists; `docs/design/DESIGN.md` is **Approved — Stitch baseline (2026-11-17)** | `docs/design/DESIGN.md:3` |
| Ollama on web | **Opt-in (W1-2b DONE)** — empty default URL, no import-time fetch, reachability probe before any call | ADR-009, `wave1-2-boundary.md` |
| User-imported content | **Private (W1-2c DONE)** — embedding-less imports stored and stamped `USER_PRIVATE`, retrieved via ranked FTS RPC scoped by `auth.uid()` | ADR-009, `wave1-2-boundary.md` |
| Local DB / RLS / privacy proof | **DONE (W1-3)** — 104/104 RLS cases, 9/9 two-user RPC cases, 247/247 governance harness, post-hardening loop green. **`supabase db reset` from zero: DONE** — all 46 migrations apply cleanly from a fresh local stack (migration-repair follow-up completed: duplicate timestamps renumbered, missing `CREATE TABLE IF NOT EXISTS` added for `quiz_sessions`, `user_progress`, `cached_roadmaps`, `document_chunks`, `embedding`, `metadata`, `event_name`, `learning_mode`, `timestamp`, `user_id`, `curriculum_scope`; `vector` extension created before `hnsw` index; analytics disabled in config to avoid sidecar health-check failure). | `docs/evidence/wave1-3-local-supabase.md` |

---

## Gates run this session (local)

> Rows below marked with an older sprint are historical. For current `HEAD` (Sprint 33,
> `perf/lighthouse-80`), use `docs/evidence/2026-11-23-lighthouse-80.md`: typecheck 0 errors;
> lint 0 errors / 148 warnings; `npm test` 92 files / 515 tests; imports 423 files;
> boundaries 0 violations; AI boundary PASS; source guard 450 files; bundle guard 495 files;
> entry/login budgets PASS; desktop Lighthouse `/` 89–92 and `/login` 91–92 over 3 runs;
> `npm run build` exit 0; E2E smoke 9 passed; QA runner green; `npm run audit:full` exit 0.
> Prior Sprint 31 proof: `docs/evidence/2026-11-22-cross-device.md`.
> Prior Sprint 30 proof: `docs/evidence/2026-11-22-truthful-gates.md`.
> Prior Sprint 29 proof: `docs/evidence/2026-11-22-core-loop-truth.md`.
> Prior Sprint 25 proof: `docs/evidence/sprint25-answer-source-label.md`.
> M1 final gate proof (`docs/evidence/m1-final-gates.md`): 84 files / 484 tests, QA clean retry
> (one first-run 5 s timeout recorded), build 1,750 modules / 37 assets / 40 JS bundles.

| Gate | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | ✅ 0 errors — unmasked since W1-1 (`@axe-core/playwright` now declared; fresh-copy proof passes) |
| Lint | `npm run lint` | Historical Sprint 23: 0 errors / 166 warnings. Current Sprint 31: 0 errors / 149 warnings (gate enforced, no `\|\| true`); none in changed files. |
| Tests | `npm test` | Historical Sprint 23: 81 files / 457 tests. M1: 84 files / 484 tests. Current Sprint 31: 91 files / 510 tests — all pass on a serial run (one parallel-run load flake recorded in the evidence). |
| Route smoke (W1-4/T3) | `npx vitest run -c vitest.config.js tests/smoke/routes.smoke.test.tsx` | ✅ 44/44 — all 42 remaining `app/` routes discovered from disk and their real lazy screens preloaded + mounted; 4 injected defects (broken import, non-component, child crash, crash inside a real screen) each rejected; deterministic empty-topic quiz regression passes |
| Tab nav gate (W1-4/T4) | `npx vitest run -c vitest.config.js tests/navigation/tabs-layout.test.tsx` | ✅ 6/6 — one `/` owner, six accessible tabs, keyboard/focus and selected state; failed 2/6 before the shadow route and dead components were removed |
| Quiz reliability (W1-4/T5) | `npx vitest run -c vitest.config.js tests/flows/quiz.reliability.test.tsx` | ✅ 7/7 — offline short-circuit (orchestrator never called), friendly provider error with bounded retries, 30 s deadline abort for a never-settling promise, cancel + unmount abort with no stale state, real-screen error/Retry UI; all 5 original gaps failed before the fix |
| Live auth flow (W1-4/T6) | `npm run test:auth-flow` | ✅ 4/4 — sign-up→signed-in, Mailpit confirmation link→`/update-password` with session, password reset→`updateUser`, OAuth return path; injected wrong-route defect rejected 2/4. Pinned to easytutor 54331/54325 (never `supabase status`) |
| Production web export | `npm run build` | Historical Sprint 23: ✅ exit 0 (1,752 modules, 41 bundles, 37 assets). Current M1: exit 0 — 1,750 modules, 40 JS bundles, 37 assets; `dist/` is git-ignored and the tree stayed clean. |
| Circular dependencies | `npm run lint:cycles` | ✅ 0 errors / 6 `no-orphans` warnings (368 modules, 1,450 dependencies; type-aware graph via `tsPreCompilationDeps`) |
| Architecture boundaries | `node scripts/architecture/validate_boundaries.js` | Historical Sprint 23: ✅ 0 violations. Current M1: 0 violations. |
| Local RLS matrix (W1-3) | self-checking `psql -f` harness on throwaway Supabase PG 17 | ✅ 104/104 cases; anon refused on 7/7 user tables, cross-user 0 rows |
| Two-user RPC privacy (W1-3) | real SQL on both retrieval RPCs | ✅ 9/9 cases; A↔B isolated, claim-less caller 0 rows |
| RLS governance harness | `bash scripts/security/run_rls_matrix_local.sh` | ✅ 247/247 pass, 0 fail, 0 blocked |
| `supabase db reset` from zero | `supabase db reset` on local stack (port 54322) | ✅ DONE — all 46 migrations apply cleanly from zero (migration duplicates renumbered; missing `CREATE TABLE IF NOT EXISTS` added for `quiz_sessions`/`user_progress`/`cached_roadmaps`/`document_chunks`; `vector` extension before `hnsw` index; analytics disabled in `config.toml` to avoid sidecar health-check failure) |
| QA runner | `node scripts/qa/qa_runner.js` | Historical Sprint 23: ✅ SUCCESS (81 files / 457 tests). Current M1: first run failed on one 5 s timeout (483/484); clean retry SUCCESS with 84 files / 484 tests — both runs in `docs/evidence/m1-final-gates.md`. |
| AI boundary (M1) | `node scripts/qa/check-ai-boundary.mjs` | `[AI BOUNDARY] PASS` — no direct rail call and empty default Ollama URL; the guard now also rejects direct Groq/Anthropic endpoints. |
| Secret exposure guard | `npm run guard:secret-exposure` | ✅ exit 0 — 274 client source files scanned; no service_role, Supabase secret key, Anthropic key, or service_role JWT in client code |
| Public env guard | `npm run guard:public-env` | ✅ exit 0 — 2 EXPO_PUBLIC_* names checked against allowlist; no unallowed client-bundled env names |
| Secret-pattern scan (working tree + origin/main..HEAD) | `rg` for `AQ\.`, `AIza`, `gsk_`, `sk-` patterns | ✅ 0 matches in EasyTutor source code and 0 matches in `origin/main..HEAD` commits. 2 pre-existing matches in `docs/security/` third-party Stripe JS audit artifacts (D-07, not EasyTutor secrets; excluded from `guard:secret-exposure` scan scope). `.env.local` exists (git-ignored, new Stitch key provided by Daniel via environment); only `.env.example` is tracked. |
| Web entry budget | `npm run perf:budget` | ✅ gzip 437,125 B / 450,000 B; raw 1,671,056 B / 1,750,000 B; 39 route chunks (min 30) — re-measured at final HEAD |
| Login-route JS transfer ratchet (W1-6) | `npm run perf:login-route` | ✅ 732,396 B transferred @ 390px (budget **revised** 733,000 B — raised by 2,157 B to accommodate two new Slice 3 routes: app/tutor/session.tsx and app/practice/index.tsx; may only decrease — 604 B headroom). Dead `loginRouteGzipBytes`/`loginRouteRawBytes` fields removed; injected breach rejected (exit 1); meta-test `tests/perf/perf-budget-fields.test.ts` 2/2 proves no unenforced field. |
| Framework floor (Epic 4) | trivial expo-router web app (built in temp dir, cleaned up) | ✅ Entry chunk: 1,091,204 B raw / 287,048 B gzip for a trivial one-route expo-router app (expo ~57.0.31, expo-router ~57.0.29, react-native 0.86.3, react 19.2.3). Framework alone consumes ~287 KB gzip — the ≤300 KB login-route target is unrealistic because the floor leaves ~13 KB for all app code. Daniel must approve a revised target. |
| Browser core-loop demo (W1-5) | `npm run e2e:full` | ❌ NOT RUN — available RAM 1,712 MiB (< 2 GiB threshold); browser context closed mid-signup ("Target page, context or browser has been closed") during `W1-5 Phase 1 DONE demo` sign-up test; 1 failed / 2 did not run of 3 demo tests. `e2e:smoke` (9/9) passes independently. |
| No-backend smoke (W1-5) | `npm run e2e:smoke` | ✅ 9/9 (53.2 s) — login render, deep links (high_school/university/self_directed), SPA fallback reload (200), confirmation path, PWA manifest/SW/icons at 390px mobile against local Supabase |
| Lighthouse desktop Performance (Sprint 33; user decision 2026-11-23) | `npm run perf:lighthouse` desktop preset on / and /login | ✅ MET on the real local export — three consecutive runs: `/` 89/92/91 and `/login` 91/92/91; TBT 180–220 ms. No budget, timeout or threshold changed. ❌ Vercel browser production on 2026-11-23 measured `/` 65→71, `/login` 74→66 (TBT 520–760 ms, load 3.58–6.20) and is **NOT** a pass. | `docs/evidence/2026-11-23-lighthouse-80.md`, `docs/evidence/2026-11-23-vercel-access-and-live-proof.md`, `sprints/sprint_33_lighthouse_80.md` |
| Lighthouse mobile Performance | `npx lighthouse` mobile 390px on / and /login | ❌ NOT MET — `/` 45, `/login` 46 on the final export (FCP 3.0 s, LCP 6.2 s, TBT 1.38–1.52 s). Historical mobile runs were 49/58. The 287 KB gzip framework floor and 732 KB login transfer remain binding; the 2026-11-19 decision to keep the target and mark NOT MET still stands for mobile. | `docs/evidence/2026-11-23-lighthouse-80.md`, `docs/evidence/ground-truth-2026-11-18.md §S8`, `docs/evidence/m1-followups-decisions.md` |
| axe accessibility scan | `@axe-core/playwright` on hydrated exported routes at 360/390/768/1280 px | ✅ 0 violations in 48 checks across `/`, login, study, and quiz; root status banners are named regions and the check waits for the transient shell skeleton to leave. Native screen-reader review remains unmeasured. | `tests/e2e/axe-a11y.test.ts`, `docs/evidence/sprint103-g19-web-targets.md` |
| Hard-coded hex literals | `node scripts/design/check-no-raw-hex.mjs` | ✅ PASS at scanner scope — 348 shipped source files scanned; raw hex is limited to token declaration files. | `docs/evidence/sprint102-kilo-report-verification.md` |
| Strings outside t() | `npm run check:i18n` plus component AST scan | ⚠️ PARTIAL — current gate passes 82 shipped `app/` + `screens/` files with zero detected visible literals outside `t()`; separate AST scan still reports 98 visible literals in 37 component TSX files. | `docs/evidence/sprint103-debt-remeasurement.md` |
| DESIGN.md status | `docs/design/DESIGN.md:3` | ✅ APPROVED — "Status: Approved — Stitch baseline (2026-11-17). Replaces the Phase 2 draft palette." | `docs/design/DESIGN.md` |
| sw/fr text-expansion | Manual layout review | ⏳ NOT ASSESSED — French and Kiswahili typically 20-30% longer than English. Layouts use flexible sizing (flex-1, flex-row) but fixed containers may break. Requires Daniel review. | — |

## Gates RED (reproduced, not hidden)

- **CI, Phase 1 merge run `43927712086`:** tests failed —
  `tests/flows/quiz.wrongAnswers.test.ts` `expected 0 to be greater than or equal to 2`.
  Cause: retrieval silently falls back to an empty FTS table when Ollama is absent; the test
  only stubs the vector RPC (external-state nondeterminism). W1-1 fixes the cause.
- **CI, Phase 2 merge run `44050144294`:** typecheck failed —
  `TS2307: Cannot find module '@axe-core/playwright'` and `TS7006: Parameter 'v' implicitly
  has an 'any' type` at `tests/e2e/axe-a11y.test.ts`.
- **Fresh-clone reproduction this session:** `git clone @ cae99d9` → `npm ci` → `npm run
  typecheck` exits 2 with the exact two errors above. The local green is therefore not a
  valid CI signal.
- **Vitest `testTimeout`:** raised to `10000` ms in commit `ebe493c` to mask flakiness; the
  original config had no override (5 s default). **W1-1 has removed it**; no named test uses a
  raise.
- **W1-1 verification status:** a fresh copy of the working tree (no `node_modules`/`dist`/`.git`)
  passes all 12 CI steps in order, but the branch is **unpushed**, so GitHub Actions has not
  run on it. CI is only proven green locally until Daniel pushes. Evidence:
  `docs/evidence/wave1-1-ci-green.md`.
- **Phase 2 acceptance:** NOT MET. Lighthouse mobile Performance **36** in the Phase 2
  verification run; re-measured this session against the exported `dist/` at `/login`:
  **26** (FCP 9.7 s, LCP 20.4 s, TBT 3,980 ms, Speed Index 11.3 s, CLS 0) — target ≥ 80.
  axe 48/48 pass; Playwright visual baselines 69 pass / 27 fail of 96; login-route JS
  **730,799 B** transferred (target ≤ 300 KB) — now enforced as a decreasing ratchet by
  `npm run perf:login-route` (frozen ceiling 730,843 B, 44 B headroom); reaching 300 KB is an open investigation note (no work),
  not a claim. Raw Lighthouse JSON: `/tmp/wave1-lighthouse.json`, measurement and
  investigation note in `docs/evidence/wave1-6-budgets.md`.

---

## Phase 1 — Core loop — PARTIAL

Branch `phase1-core-loop` targeted: a learner on a 390 px phone can sign up, confirm, onboard,
import notes, ask a cited question, take a quiz, review weak spots, reload, deep-link and go
offline/online without losing data.

| Task | Honest state |
|---|---|
| T0 Build + SPA | DONE — `web.output: "single"`, SPA fallback, build exits 0 |
| T1 Profile read + owner map | DONE — `src/infrastructure/database/tableGovernance.ts` maps owner columns and portal scoping |
| T2 AI/Tutor/import boundary | **DONE (W1-2, superseded for routing by M1/ADR-010)** — hosted AI routed through `ai-proxy`; direct rail blocked at CI gate; Ollama opt-in with reachability probe; embedding-less imports stored and forced `USER_PRIVATE`; ranked FTS RPC with `auth.uid()` scoping; forward relabel migration for pre-existing user chunks; proxy health from the live model list. M1 adds one shared selector and truthful source reporting. `docs/evidence/wave1-2-boundary.md`, `docs/evidence/m1-t2-provider-truth.md`. |
| T3 Route smoke | **DONE (W1-4/T3)** — all 42 `app/` routes discovered from disk, imported without catch and their real lazy screens preloaded + mounted inside a real error boundary; any caught render error or skipped import fails the suite. Old wrapper-only false gate and wrapper-only proof replaced; 4 injected defects proven rejected, incl. a crash inside a real screen. `docs/evidence/wave1-4-t3-t6.md` |
| T4 One home / navigation | **DONE (W1-4/T4)** — `app/index.tsx` shadow route and `CommandCenter`/`NavigationBar` dead components deleted; `/` is owned solely by `app/(tabs)/index.tsx`; six-tab layout is the only nav with keyboard/focus + selected-state gates. `docs/evidence/wave1-4-t3-t6.md` |
| T5 Quiz cancel/offline/failure | **DONE (W1-4/T5)** — `withDeadline()` gives one 30 s wall-clock budget (was ~93 s with nested timeout×retry), real `AbortController` cancel on refresh/unmount threaded to the orchestrator and AI timeout, immediate offline short-circuit, friendly provider error + Retry. 7/7 real-path tests; all original gaps reproduced failing first. `docs/evidence/wave1-4-t3-t6.md` |
| T6 Auth E2E | **DONE at protocol level (W1-4/T6)** — real local GoTrue + Mailpit: sign-up→session, confirmation link→`/update-password` with usable token, reset→`updateUser`; `npm run test:auth-flow` 4/4. Google OAuth round-trip is **manual-only** (no credentials); local allow-list is not enforced — production URL settings for Daniel in `docs/evidence/wave1-4-t3-t6.md` §6 |

---

## Phase 2 — World-Class UI — NOT ACCEPTED

- Corrected 2026-11-19 (`docs/evidence/phase2-premise-audit.md`): the old claim that all
  seven Phase 2 screens were unwired dead code was **false**. `screens/tutor/session.tsx`
  and `screens/practice/index.tsx` are already wired as deep links from commit `4f25e28`;
  `screens/home/today.tsx` is archived at `archive/screens/home/today.tsx`.
- Sprint 27 flipped the **settings** route to the Phase 2 screen after porting the live
  Ollama config, per-role model-status detection and `PortalSwitcher`
  (`sprints/sprint_27_phase2_settings_port.md`, `docs/evidence/phase2-settings-port.md`).
- Library, Progress and Setup have code-level wiring as of Sprint 32. Library accepts
  pasted private notes through the governed import service and lists persisted documents;
  Setup persists subject and goal choices; Progress renders current store data without an
  artificial delay. These are not claims of full browser/device acceptance.
- `docs/design/DESIGN.md:3` reads `Status: Approved — Stitch baseline (2026-11-17)`.
- Acceptance criteria: **NOT MET** (see table above). No Phase 2 evidence files existed before
  this pass; W1 evidence is now under `docs/evidence/wave1-*.md`.
- Locale files exist and screens use `t()`; no user-facing string migration claim is made
  beyond that.

---

## Live in code (structural — not end-to-end proven this session)

- Portal scoping: `portalFromMode()` resolves `high_school` / `university` / `knowledge_explorer`;
  governed reads/writes in `src/infrastructure/database/` stamp `user_id`/`portal_type`/
  `updated_at` and fail closed on an unresolved portal (Constitution Article III).
- Learning engines (mastery, performance, trends, spaced repetition, weakness prediction,
  learning plan, adaptive curriculum, knowledge graph, learning coach) compile and have unit
  coverage; cross-device round-trip against a live cloud instance is **not** proven.
- AI routing and reliability (`lib/ai/providerSelection.ts`, `providerResolver.ts`,
  `reliability.ts`) resolve one rail per request — hosted proxy → opt-in/reachable Ollama →
  offline — and report the rail actually used (`hosted_proxy`, `local_ollama`, `cache`,
  `placeholder`, `offline`). There is no silent cross-rail switch after failure (ADR-010,
  M1 T2/T3). The disabled direct rail removal is done in W1-2 and extended to direct
  Groq/Anthropic endpoints in M1.
- Offline-first stores (`store/`, `data/`), PWA service worker and SPA fallback are present.
- Migrations are present as SQL in `supabase/migrations/` (RLS hardening, governed cloud sync,
  atomic daily AI cap). The two new W1-2 migrations apply cleanly in order, and the coherent local
  DB (canonical `schema.sql` + migrations) is proven in W1-3. W1-5 adds a third forward migration,
  `20261117_setup_wizard_preferences.sql`, because the wired wizard wrote seven columns absent
  from `profiles` and silently degraded to local-only; it is idempotent and applied locally with
  `psql -v ON_ERROR_STOP=1`. **Applying the full chain from zero is DONE** — `supabase db reset`
  exits 0 on branch `fix/truth-pass` (migration duplicates renumbered; missing `CREATE TABLE IF NOT EXISTS`
  added where earlier migrations referenced tables created later; `vector` extension created before
  `hnsw` index; analytics disabled in `config.toml` to avoid sidecar health-check failure).

## Stubbed / partial

- Live-network round-trips (real hosted provider through the deployed proxy, cloud Supabase, and
  a physical Ollama endpoint) are not proven. M1's proofs mock only the network edge.
- Momentum/trend persistence cross-device round-trip is not proven.
- Phase 2 acceptance remains incomplete; Library/Setup/Progress wiring is implemented at
  code level, while desktop route/hover proof and other acceptance requirements remain open.
  Commerce/payments remain archived (`archive/lib/commerce`).

## Blocked (outside the repo)

- Real Supabase project credentials and provider API keys (`.env*.local` is git-ignored by
  design) for staging/production verification.
- Physical-device verification (auth → chat → quiz → progress on Expo Go).
- Staging/production migration application — Daniel's steps in `docs/evidence/wave1-final.md`.
- Supabase Auth URL settings — Daniel's steps in `docs/evidence/wave1-4-t3-t6.md` §6 (Site URL,
  four redirect URLs, email confirmation ON in prod, Google callback).

## Known gaps

- `any`-typed sites remain in `src/`/`lib/` (tracked backlog; no new `any` permitted).
  Since Sprint 108, `eslint` warns on `no-explicit-any` (warn, not error, so the
  gate stays green); new code must introduce zero new warnings. Evidence:
  `docs/evidence/sprint108-governance-upgrades.md`.
- ESLint is at **0 errors / 0 warnings** on current `HEAD` (Sprint 104 G-28 cleared the
  last 106 `no-unused-vars` warnings). 6 dependency-cruiser `no-orphans` warnings remain;
  they are genuine unwired modules documented in
  `docs/evidence/sprint104-g28-lint-debt.md`, not lint noise.
- Mobile-preset Lighthouse remains NOT MET (`/` 45, `/login` 46). Desktop ≥80 was closed in
  Sprint 33 per the user's 2026-11-23 decision; the mobile preset was not relabelled or
  hidden. `docs/evidence/2026-11-23-lighthouse-80.md`.
- Local desktop Lighthouse is host-load-sensitive: at release time on a loaded host (load
  average ~2.7, user-owned Chrome renderer at ~83% CPU) the fail-closed gate returned `/` 70
  then 75 with TBT 440–540 ms on a byte-identical JS bundle; five earlier runs on that bundle
  were 89–92. Recorded, not hidden: `docs/evidence/2026-11-23-release-1.16.0.md`.
- One QA-runner 5 s timeout was observed on the first final gate run
  (`tests/flows/quiz.wrongAnswers.test.ts`, 483/484); an isolated run and a clean full retry
  passed. Root cause is not claimed; no timeout or assertion was changed. Recorded in
  `docs/evidence/m1-final-gates.md`.
- **Corrected 2026-11-22:** the earlier claim that `src/infrastructure/evidence/index.ts` is
  unreferenced was false — `store/mathJourneyStore.ts:5` imports `supabaseEvidenceWriter` from it.
  No archive decision is pending on that module.
- Retrieval is honest (empty result, never a false match) when no chunk matches.
- `vitest` uses a 4-worker cap because one-worker-per-CPU oversubscribed shared machines;
  assertions are unchanged.
