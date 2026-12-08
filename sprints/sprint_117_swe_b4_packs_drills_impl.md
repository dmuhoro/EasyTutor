# Sprint 117 — SWE B4 Packs, Lessons & Drills (IMPLEMENTATION)

Implements the spec in `sprints/sprint_116_swe_b4_packs_drills.md` (§4–§8).
B2 remains spec-only, so packs reference B2 subject ids as plain strings.

## 1. What landed

NEW `src/domain/swe/schema.ts` — structural mirror of
`src/domain/language/schema.ts`: `SwePackSchema` (`packId`, `title`,
`subjectId` min-1 + `UNI-SWE-` prefix, `source_status: enum(['DRAFT'])`
DRAFT-only, semver `version`, min-1 `provenance`, units min-1 with
`{unitId, title, sweLevel, challenges min-1}`). `sweLevel` locks the B2
module bands to `FOUNDATIONS / INTERMEDIATE / APPLIED`. Three challenge
kinds mirroring the language kinds: `recall` (multi-token `targetTokens`),
`code_cloze` (`correctOption`-in-`options` refine), `concept_mcq`
(`correctIndex`-in-range refine). Pack-wide `superRefine` rejects
duplicate `unitId` and duplicate challenge `id`.

NEW `src/domain/swe/validation.ts` — mirror of
`src/domain/language/validation.ts`: `validateSwePackSources()` returning
`{packs, errors}`; CI/tests only, never the browser runtime.

NEW `src/domain/swe/packs/swe-foundations-starter.json` —
`packId: swe-foundations-community-starter`, DRAFT, `0.1.0`, self-authored
structure-only prompts over B2 subjects 1–2 (Programming Foundations,
DSA): 2 units × 3 challenges (one of each kind). Provenance names DRAFT
status, disclaims any official award, and requires named human review.

NEW `src/domain/swe/runtime.ts` — line-for-line behavioral mirror of
`src/domain/language/runtime.ts`: `getSweChallengesForLevel/Unit` → `[]`
on unknown input; `getSweChallengeById` / `getSweUnitIdForChallenge` /
`getSweUnitIdForLexeme` / `getSweChallengeIdForLexeme` /
`getSweChallengeByLexeme` → `undefined` on unknown input. No `fs`, no Zod.

NEW `lib/sweReview.ts` — review adapter mirroring `lib/germanReview.ts`
fail-closed throws (`[SWE REVIEW ERROR] Unknown challenge id: …`, unit-less
lexeme throw) with SWE storage keys, `university` portal, the same single
`learning_retention_profiles` table, and a local durable queue draining
ONLY through `Database.governedWrite` (no `.from()`, no `getSupabaseClient`).

Drill UI wiring — NEW `screens/swe/SweDrillScreen.tsx` (mirrors the
`LanguageDrillScreen` due-count + no-due empty state; unknown/empty drill
set renders the honest no-due state, never fabricated questions) + NEW
lazy `app/swe/drill.tsx` route (mirrors `app/language/drill.tsx`, outside
the entry chunk). Nine `sweDrill*` locale keys added identically to
`en`/`fr`/`sw` (locale parity gate stays green).

Tests — NEW `tests/domain/swe/pack.test.ts` (13 tests: all 7 spec §6 red
controls red→green, seed-drift B2-attribution pin, fail-closed runtime,
no-fs/no-zod runtime import, malformed boundary), NEW
`tests/flows/sweReview.flow.test.ts` (6 tests: seed/due, stage advance,
streak, governed flush, failure queueing, unknown-id fail-closed), NEW
`tests/screens/swe-drill.test.tsx` (3 tests: DRAFT surfaced, submit+flush
wiring, no-due empty state). Staged candidate fixture
`docs/evidence/swe-b4-staged-candidate.json` (DRAFT + UNREVIEWED) proves
the not-shipped check.

EDIT `tests/smoke/routes.smoke.test.tsx` — route count 45 → 46 and
`app/swe/drill.tsx` added to the critical-route list (the gate requires a
deliberate update per added route).

## 2. Deliberate deviations from the spec (recorded, none load-bearing)

- Pack-level `subjectId` is the foundations-band id
  `UNI-SWE-FOUNDATIONS` (prefix-valid per schema) rather than one of the
  12 B2 subject ids, because the starter is a band pack spanning subjects
  1–2 while the schema carries a single pack-level id. Per-subject
  attribution lives on `topicTag` (`UNI-SWE-<SUBJECT>:<topic>`), pinned by
  the seed-drift test. When B2 merges, either split into per-subject packs
  or extend the validator to accept band ids — the test names the 12 ids
  so the re-verification is mechanical.
- No separate CI pack-validation script was added: no such script exists
  for language packs either — `validate*PackSources()` is exercised by
  vitest, and `npm test` is the CI gate (`.github/workflows/ci.yml`).
- The drill screen omits TTS/AI-explanation buttons (German-only rails);
  check/submit/flush/streak wiring is identical.

## 3. Gates (this session, observed)

- `npm run typecheck` — 0 errors.
- `npm run lint` — 0 errors (152 warnings, all pre-existing, none from new/touched files).
- `npm test` — full suite green (after the route-count update the smoke gate required).
- `node scripts/architecture/validate_boundaries.js` — 0 violations.
- `node scripts/qa/qa_runner.js` — recorded in evidence.
- `npm run build` — recorded in evidence.

## 4. Still open (not B4)

B3 edges, B5 picker/roadmap/quiz wiring, B2 implementation itself, any
portal or facade change, hosted proofs (B10). Push blocked the same way as
B8 (remote denies anonymous write; owner must push).
