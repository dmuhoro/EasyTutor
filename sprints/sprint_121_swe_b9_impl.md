# Sprint 121 — B9 impl: offline-cache dispositions + offline screen proof

**Status:** implemented 2026-12-08 from spec `sprints/sprint_120_swe_b9_cache_trace.md`
(B9 "Unconfirmed, needs trace"; acceptance: caller trace per cache, or wiring
fix + test; offline quiz/lesson path proven against a real screen test).
SPEC-conformant implementation; no production logic changed (one comment-only
addition to `lib/cache.ts`).
Constitution Articles I (fail closed), II (no silent drops), III (governed
facade, ADR-006) respected; no `.env` touched; layers sequential per VII.

## 1. Decisions (spec §2a/§2b — recorded here as required)

- **§2a `LocalCognitiveStore` → Option B (keep as-is, pinned).** Justification:
  the store is a fail-closed semantic backstop whose only contract is
  "unsupported ops reject"; production traffic flows through the three
  `Offline*Cache` modules and a second wired store would be a second source
  of truth for cached offline state. Pin: `tests/runtime/offline-cache-wiring.test.ts`
  asserts (a) zero production importers repo-wide and (b) `executeGeneric`
  still rejects.
- **§2b screen path → Option B (keep `lib/cache.ts` as the screen path, pinned).**
  Justification: `lib/cache.ts` is the proven screen-serving cache; B9 engines
  remain the inference-layer cache. Key-ownership table is documented in-code
  (`lib/cache.ts` header: `cache_res_*`/`cache_topics_*`/`cache_quiz_*` =
  screens; `offline_*` = engines; `cognitive_state:*`/`execution_record:*` =
  unwired backstop) so a future reader does not "unify" them unsafely. Pin:
  `tests/screens/study-offline-cache.test.tsx` seeds the owning layer and
  asserts the other layer's absence changes nothing.
- **§2c cross-link:** untouched (out of B9 scope per spec).

## 2. What was added (no production logic edits)

| File | Change |
|---|---|
| `tests/runtime/offline-cache-wiring.test.ts` | NEW (8 tests): per-cache engine-deep wiring pins — seeded lesson/quiz/reasoning served via `LocalInferenceEngine.executeInference`; miss fail-closed; `OfflineInferenceEngine.tryCache` hit/miss; `LocalCognitiveStore` production-unimported + `executeGeneric` rejects; no render-layer file imports B9 engine/store modules |
| `tests/screens/study-offline-cache.test.tsx` | NEW (4 tests): REAL `screens/tabs/study.tsx` mount — seeded `cache_res_*` renders offline with no `askTutor` call; unseeded offline renders the honest empty state with no call and no fabrication; offline rail limited to cached topics with zero `offline_*` keys present; failed request queued then replayed with byte-identical payload, queue drained, answer persisted and rendered exactly once |
| `lib/cache.ts` | Comment-only key-ownership table (Option B doc pin; zero logic change) |

## 3. Spec §3 proof mapping

1. Seed owning-layer fixtures (one `cache_res_*` lesson + `cache_topics_*` rail) ✓ test 1/3.
2. Real screen renders seeded content offline; no AI/fabricated content ✓ test 1
   (`askTutor` never called, `source: 'cache'`, `isCached: true`).
3. Offline queue replay preserves payload exactly once ✓ test 4 (deep-equal
   replay args, queue drained, single persisted + rendered answer).
4. Negative: cleared keys → honest offline empty state ✓ test 2.
5. Gate: typecheck 0, lint 0, touched suites green, boundary validator 0,
   evidence entry (this sprint + `docs/evidence/2026-12-08-swe-b9.md`) ✓ below.

## 4. Observation (not fixed — pre-existing, out of B9 scope)

While proving test 4, settling the zustand-persist rehydration (`hasHydrated`)
before interacting was required: a rehydrate landing mid queue-replay refires
the replay effect with the same pending array and can double-deliver the
queued answer. The replay effect has no in-flight guard. Left untouched per
minimal-change (stable logic, outside B9); a future sprint may add the guard
with its own red→green proof.

## 5. Out of scope

No DB/migration, no hosted writes, no device work, no SWE cross-link rail edit.
`STATUS.md` + `CHANGELOG.md` updated.
