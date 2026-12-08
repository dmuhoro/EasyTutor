# Sprint 120 — B9 spec: offline-cache caller wiring trace (SPEC ONLY, no implementation)

**Status:** spec written 2026-12-08 from research (prior result 1). **Do NOT implement** in this sprint.
**Backlog ref:** `docs/programmes/easytutor-recovery-backlog.md:21` (B9 "Unconfirmed, needs trace"),
`:34` (existence confirmed, callers untraced), `:47` (acceptance: caller trace per cache, or
wiring fix + test; offline quiz/lesson path proven against a real screen test).
Layers sequential per Constitution Article VII; docs per Article VI.
Constitution Articles I (fail closed), III (governed facade, ADR-006) respected; no `.env` touched.

## 1. Per-cache verdict table

| cache | verdict | caller chain (production) |
|---|---|---|
| `OfflineLessonCache` (`src/runtime/offline/offlineLessonCache.ts`, key `offline_lesson_cache`, 7d TTL) | WIRED (engine-deep, UNWORN from screens) | `OfflineInferenceEngine.tryCache/executeOfflineLesson` (`src/runtime/offline/offlineInferenceEngine.ts:27-29`) + `LocalInferenceEngine.readCachedData` (`src/runtime/local/localInferenceEngine.ts:31-33`) ← `CognitiveExecutionGraph` (`src/runtime/cognitiveExecutionGraph.ts:27-28`) ← `HybridRuntime.execute` (`src/runtime/hybridRuntime.ts:35`) ← `HybridInferenceRouter.execute` (`src/intelligence/routing/hybridInferenceRouter.ts:82`) and `CognitiveAgentKernel` (`src/agents/cognitiveAgentKernel.ts:62`); `LocalInferenceRouter.execute` maps the `offline_cache` result (`src/runtime/local/localInferenceRouter.ts:18-59`) |
| `OfflineQuizCache` (`src/runtime/offline/offlineQuizCache.ts`, key `offline_quiz_cache`, 3d TTL, `getMasteryAppropriateQuiz`) | WIRED (engine-deep, UNWORN from screens) | Same chain as above via `executeOfflineQuiz` / `readCachedData` quiz branch |
| `OfflineReasoningCache` (`src/runtime/offline/offlineReasoningCache.ts`, key `offline_reasoning_cache`, 5d TTL, `hit_count`, `getContextualReasoning`) | WIRED (engine-deep, UNWORN from screens) | Same chain as above via `executeOfflineReasoning` / `readCachedData` reasoning branch |
| `LocalCognitiveStore` (`src/runtime/local/localCognitiveStore.ts`, `cognitive_state`/`execution_record` prefixes, `executeGeneric` throws fail-closed) | UNWORN in production | Zero production imports. Sole importer is `tests/runtime/local-inference-fail-closed.test.ts:4` (fail-closed probe: cache-miss refused, unsupported-op no-fabrication, `executeGeneric` reject) |

**Screen-path finding:** no real screen touches any B9 module. `screens/tabs/study.tsx:100,164-166,517-519`
serves offline via `lib/cache.ts` (`getCachedTopicsForSubject`/`saveResponse`/`getCachedResponse`,
`cache_res_`/`cache_topics_` keys) + `lib/retrieval.ts getAvailableChapters` + reliability `cacheKey`;
`study.tsx:170-184` queues AI requests offline and replays via `askTutor`. So B9 acceptance is
currently **UNMET**: traces exist engine-deep, but the offline quiz/lesson path is unreachable from
any real screen and no screen test seeds the B9 keys.

## 2. UNWORN items: fix plan or keep-as-is justification + pinning test

### 2a. `LocalCognitiveStore` — UNWORN in production

- **Decision for implementer (pick one, record the choice in the impl sprint):**
  - **Option A (wire it):** import `LocalCognitiveStore` in `LocalInferenceEngine` as the backing
    store for `readCachedData` (replacing or layering under the current store), so the
    `cognitive_state`/`execution_record` prefixes become the live offline path. Must keep
    `executeGeneric` fail-closed (throws, never fabricates) per Constitution Article I, and all
    reads stay behind the governed facade (Article III — engines are already below the UI
    boundary; no screen may import the store directly).
  - **Option B (keep as-is):** justification — the store is a fail-closed semantic backstop whose
    only contract is "unsupported ops reject"; production traffic flows through the three
    `Offline*Cache` modules and needs no second store. Keeping it unwired avoids a second source
    of truth for cached offline state.
- **Pinning test (required under either option):** extend
  `tests/runtime/local-inference-fail-closed.test.ts` (or a sibling file) to assert the chosen
  contract: under Option A, a seeded `cognitive_state` row is returned by `readCachedData` and an
  unseeded key still fails closed; under Option B, assert `LocalCognitiveStore` remains
  production-unimported (repo-wide import lint / boundary-validator rule) AND that `executeGeneric`
  still rejects, so a future accidental wiring that fabricates is caught.

### 2b. Screen path bypasses all four B9 modules — UNWORN from screens

- **Decision for implementer (pick one, record the choice in the impl sprint):**
  - **Option A (wire screens to B9):** route `study.tsx` offline reads through `OfflineInferenceEngine`
    (or `LocalInferenceEngine.readCachedData`) with `lib/cache.ts` retained strictly as the
    persistence adapter, so `offline_lesson_cache` / `offline_quiz_cache` keys become the keys a
    real screen renders from. Offline queue replay (`study.tsx:170-184`) must still fail closed
    (no fabricated tutor answers while offline).
  - **Option B (keep `lib/cache.ts` as the screen path):** justification — `lib/cache.ts` is the
    proven screen-serving cache and B9 engines remain the inference-layer cache; the two layers
    must then be documented as intentionally separate (screen cache vs inference cache) with an
    explicit key-ownership table (`cache_res_`/`cache_topics_` = screens, `offline_*` = engines)
    so a future reader does not "unify" them unsafely.
- **Pinning test (required under either option):** a test that seeds the OWNING layer's keys and
  asserts the screen renders from them while the other layer's absence changes nothing (Option B),
  or seeds `offline_quiz_cache`/`offline_lesson_cache` and asserts the screen renders from them
  (Option A). This is the screen-proof test in §3; it doubles as the keep-as-is pin.

### 2c. Cross-link note (context, not B9 scope)

SWE is already registered under the `university` portal (dual taxonomy registry + constants +
pack + `skillGraph` + governed drill/review) and surfaces in the unfiltered explore library list;
`knowledge_explorer` holds no SWE node per D1, and the free-form rail handoff is the generic
`?topic=` study path. Minimal cross-link wiring (rail-level card/filter routing to the SWE drill
or study `topicId`, reads via the governed layer, plus tests) belongs to its own sprint, not B9 —
recorded here only so the B9 screen-proof plan (§3) does not accidentally re-scope into it.

## 3. Offline-path screen proof plan (B9 acceptance)

1. **Seed:** write `offline_lesson_cache` (Option A) or `cache_res_` (Option B) fixtures for one
   lesson + one `getMasteryAppropriateQuiz` quiz row in the screen test setup.
2. **Render:** mount `screens/tabs/study.tsx` (or the SWE drill screen for the quiz half) with
   network unavailable; assert the seeded lesson/quiz content renders and no AI/fabricated content
   appears (fail-closed, Article I).
3. **Replay:** enqueue one tutor request while offline, restore connectivity, assert replay via
   `askTutor` preserves the queued payload exactly once (idempotent, no silent drop — Article II).
4. **Negative:** clear the seeded keys, re-render offline, assert the honest offline empty state
   (no stale render, no fabricated fill).
5. **Gate:** `npm run typecheck` (0 errors), `npm run lint` (0 errors), `npm test`, boundary
   validator (0 violations — no screen may import B9 engines/store directly under either option),
   QA runner, web export. Then `STATUS.md` + `CHANGELOG.md` + `docs/evidence/` entry per Article VI.

## 4. Out of scope

No production edits in this sprint. The Option A/B decisions in §2a/§2b and the proof test in §3
are specified here and implemented in the follow-up impl sprint only.
