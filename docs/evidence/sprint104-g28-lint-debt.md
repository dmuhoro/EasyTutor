# Sprint 104 — G-28 lint and orphan debt evidence

Date: 2026-12-02  
Scope: remove `@typescript-eslint/no-unused-vars` lint debt and the
dependency-cruiser `no-orphans` warnings without hiding real defects.  
Working tree: feature branch `feat/s104-g28-lint-debt` (base `7bfc46e`). Results
below are local; they are not a claim of a CI-verified commit until CI runs.

## Outcome

| Measure | Before (G-27 HEAD) | After (G-28) |
| --- | --- | --- |
| ESLint errors | 0 | 0 |
| ESLint `no-unused-vars` warnings | 106 | **0** |
| `lint:cycles` errors | 0 | 0 |
| `lint:cycles` `no-orphans` warnings | 13 | **6** |
| Vitest | 137 files / 756 tests | **138 files / 759 tests** |

The 106 lint warnings were not all dead code. Triage before editing:

- 96 were genuinely dead bindings, unused imports, unused catch bindings
  (`catch (e)` → `catch {}`), unused destructured locals, and unreachable UI
  (`showSuccess` overlay that could never be shown). These were removed with no
  behaviour change.
- The rest exposed real defects. They were fixed at the source, each with a test
  that fails without the fix, instead of being renamed `_` or deleted.

## Defects fixed (exposed by the lint warnings)

1. **`src/domain/learning/prerequisites.ts` — `paths()` recursion guard.**
   `paths(target, edges, current)` accepted a `current` set but never used it, so
   a cyclic `Edge[]` recursed unbounded. Now a revisited skill returns `[]`.
   Proof: `tests/domain/prerequisites.test.ts` → `terminates on a cyclic edge set`.
2. **`src/runtime/runtimeGovernor.ts` — ownership query error ignored.**
   A failed canonical-ownership query fell through to "no rows", which could read
   as a pass. Now `error` fails closed with an explicit reason.
3. **`lib/analytics.ts` — `user_id` attribution dropped.** The queued event's own
   `user_id` was destructured and discarded, so delayed flushes were attributed to
   whoever was logged in at flush time. Now `user_id ?? user.id` keeps the event's
   real owner.
4. **`lib/knowledgeGraphEngine.ts` — `getActiveKnowledgePath` ignored query error.**
   A failed active-path query could return stale/undefined behaviour; it now
   returns `null` explicitly on error.
5. **`lib/privacy/consent.ts` — `recordAgeVerification(age)` discarded `age`.**
   The argument was unused and unvalidated. It now validates the age (integer,
   0–120) and still persists only the verification flag (data minimisation);
   invalid input throws. The pin-shaped new test asserts the invalid path throws.
6. **`lib/adaptiveCurriculumEngine.ts` — `estimateTimeToGoal` returned a fixed
   `confidence: 0.85` and ignored `learnerId`.** Now `confidence` is the fraction
   of the path already mastered (from `getSubjectMastery`) and `days` counts only
   remaining nodes. Proof: `tests/adaptiveCurriculumEngine.test.ts` →
   `estimateTimeToGoal grounds confidence in observed mastery`.
7. **`components/QuizEngine.tsx` — `setMasteryLevel` never called.** Mastery was
   pinned at 50, so every quiz started at "medium" regardless of the learner. The
   first batch difficulty is now seeded from `getTopicMastery`, with a safe
   fallback when offline. Proof: `tests/flows/quiz-mastery-seeding.test.tsx`
   asserts the first `getQuizBatch` request is `hard` at 90% mastery; it fails with
   `medium` on the pre-fix code.

## Removed rather than silenced

- `components/ProfileSwitcher.tsx` was an unreferenced duplicate unified-profile
  UI (8 warnings, no importer). Archived via `git mv` to
  `archive/components/ProfileSwitcher.tsx` so it stays in history.
- Three callerless `prefetch(canonicalId)` methods in
  `src/runtime/offline/{offlineLessonCache,offlineQuizCache,offlineReasoningCache}.ts`
  were no-op stubs that claimed a prefetch capability the code did not provide.
  They had no callers and no interface contract, so they were removed instead of
  kept as a false capability.

## Remaining `no-orphans` warnings (documented, not deleted)

The dependency graph was **strengthened**, not loosened: `tsPreCompilationDeps:
true` was enabled so type-only imports count as real dependencies. That alone
took 13 → 7 before other work landed. The 6 remaining modules have **no
production importer** (verified by ripgrep excluding `tests/` and `archive/`):

| Module | Why it is an orphan |
| --- | --- |
| `src/domain/learning/socratic.ts` | imported only by `tests/domain/phase34.test.ts` |
| `src/domain/learning/diagnostic.ts` | imported only by `tests/domain/phase34.test.ts` |
| `src/domain/learning/adaptive-progression.ts` | imported only by `tests/domain/phase2.test.ts` |
| `src/domain/curriculum/types.ts` | type surface for an unwired curriculum module |
| `lib/payments/paymentProvider.ts` | payment design hooks; no provider is integrated |
| `lib/network.ts` | `withTimeout`/`retryAsync`/dedupe helpers; the app reimplements retry inline |

These are genuine unwired-feature gaps, not lint noise. They are recorded here
and in `docs/COMPLETION_TRACKER.md` so a future sprint can either wire them into
the live path or archive them deliberately. Deleting them to clear the warning
would hide the gap.

## Verification results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS — 0 TypeScript errors |
| `npm run lint` | PASS — 0 errors, 0 warnings |
| `npm test` | PASS — 138 files, 759 tests |
| `node scripts/architecture/validate_boundaries.js` | PASS — no violations |
| `npm run lint:cycles` | PASS — 0 errors, 6 orphan warnings, 368 modules |
| `node scripts/qa/qa_runner.js` | PASS — all systems verified |
| `npm run build` | PASS — Expo web export |

## Limits

The 6 orphan warnings above remain open by design and are documented, not
cleared. Physical-device and hosted-provider proof remain owner-gated and are not
claimed here.
