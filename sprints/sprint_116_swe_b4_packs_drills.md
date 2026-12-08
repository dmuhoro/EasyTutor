# Sprint 116 — SWE B4 Packs, Lessons & Drills (SPEC ONLY, no implementation)

## 1. Goal

Add learner-facing Software Engineering packs/lessons/drills on top of the
B2 taxonomy spine, mirroring the proven ADR-011 validated-pack pattern and
reusing the existing fail-closed drill runtime — so B5 (picker → roadmap →
quiz with a real canonical `topicId`) has drillable content to wire.

B4 acceptance (per `docs/programmes/easytutor-recovery-backlog.md`):
**validated pack (schema + adversarial red controls) + drill runtime
failing closed on unknown level/unit/id.** This sprint is SPEC + file plan
only; implementation happens in the next sprint. Do NOT implement here.

## 2. Entry gate: B8 result (prior result 2 — read in full)

B8 is **complete/green** and does not block B4:

- 6/6 spec-named `.from()` sites migrated (`lib/progress.ts` x3,
  `lib/quizProvider.ts` x2, `lib/api.ts` x1); `getSupabaseClient` dropped
  from all three, grep-clean.
- `tests/flows/b8.facadeMigration.test.ts` 7/7 green; red-before proven
  5/7 fail on stashed pre-B8 code.
- Gates: `npm run typecheck` 0 errors; `npm run lint` 0 errors;
  `node scripts/architecture/validate_boundaries.js` 0 violations;
  touched + 16 neighboring suites green.
- Docs: `sprints/sprint_116_swe_b8_facade_migration_impl.md`,
  `docs/evidence/2026-12-08-swe-b8.md`, `STATUS.md` + `CHANGELOG.md`.
- Commit `f651b1a` (one concern).

Carried gap (unchanged, not a code gap): push FAILED — remote denies
anonymous write; commit `f651b1a` is local, owner must push.
D1 deviation recorded: progress 1.3 uses the spec's read-then-upsert
fallback on `(user_id, topic_id)` because `executeGovernedWrite` update
scopes by owner+portal only.

## 3. Research basis (prior result 1 — read in full)

Reuse points for the SWE pack (all bodies inspected by research):

- Copy the `src/domain/language/` split: `schema.ts` (Zod, never in the
  browser chunk) + `validation.ts` (CI gate) + `runtime.ts` (browser-safe,
  fail-closed accessors) + `packs/*.json` seed.
- Language-drill lazy route + review-adapter pattern
  (`lib/germanReview.ts`: local durable queue draining through
  `Database.governedWrite`).
- Red-control test pattern in `tests/domain/language/`
  (`generatedCandidate.test.ts`, `pack.test.ts`).
- B2 spine: `sprints/sprint_113_swe_b2_taxonomy_seed.md` — 12 `UNI-SWE-*`
  subjects under `UNI-SWE`, DRAFT, stable-UUID topic ids. **B2 is itself
  spec-only**; B4 packs MUST NOT assume B2 code is merged. Pack content
  references B2 subject ids as plain strings and the seed-drift test
  (§7.4) re-verifies them once B2 lands; if B2 subject titles change at
  implementation time, the B4 implementer re-derives pack `topicTag`s
  from the merged `swe.ts`, never the reverse.

## 4. SWE pack schema (validated, DRAFT provenance)

NEW `src/domain/swe/schema.ts` — structural mirror of
`src/domain/language/schema.ts` (all bodies inspected):

- `SwePackSchema`: `packId` (min-1), `title` (min-1),
  `subjectId` (string min-1, must start with `UNI-SWE-`; validated
  against `swe.ts` subject list at implementation time, NOT a literal —
  unlike `sd-german`, SWE spans 12 subjects),
  `source_status: enum(['DRAFT'])` — DRAFT ONLY until a named human
  reviews; the UI surfaces that status, never an official award.
  `version` semver regex, `provenance` min-1 (must name the human
  derivation source and disclaim official status, cf. the
  `de-a1-b1-workshop.json` provenance string), `units` min-1 with
  `{unitId, title, sweLevel, challenges min-1}`.
- `sweLevel`: enum of the B2 module bands the implementer derives from
  `swe.ts` (e.g. `FOUNDATIONS` / `INTERMEDIATE` / `APPLIED`); exact
  literals fixed at implementation time and locked by the schema test.
- Challenge discriminated union on `type`, mirroring the three language
  challenge kinds with SWE-appropriate fields (recall prompt, code-cloze
  with `correctOption`-in-`options` refine, concept-mcq with
  `correctIndex`-in-range refine). Minimum-content guards mirror the
  language schema (e.g. multi-token targets, options min-2 max-4).
- `superRefine`: duplicate `unitId` and duplicate challenge `id`
  rejected pack-wide (same shape as `LanguagePackSchema` lines 70-89).

NEW `src/domain/swe/validation.ts` — mirror of
`src/domain/language/validation.ts`: `validateSwePackSources()` returning
`{packs, errors}`; imported by CI/tests only, never the browser runtime.

## 5. Structure-only content rule (B2-derived, zero copyrighted text)

Per B2 §3.1 (binding): only factual index terms — subject/module titles
from `swe.ts` as `topicTag`s plus implementer-authored prompts/notes.
No textbook prose, no scans, no copied exercise text. Every challenge
`promptEn`/`grammarNote`-analog is original, self-authored wording;
provenance string says so explicitly. Seed pack:
`src/domain/swe/packs/swe-foundations-starter.json`
(`packId: swe-foundations-community-starter`, DRAFT, `0.1.0`),
covering the B2 subjects 1-2 (Programming Foundations, DSA) first;
remaining subjects land in follow-up packs, one pack file per subject
band, never a mega-file edit.

## 6. Adversarial red-control plan

NEW `tests/domain/swe/pack.test.ts` + staged-candidate test, mirroring
`tests/domain/language/generatedCandidate.test.ts` lines 66-87 and
`pack.test.ts` (all bodies inspected):

1. RED: duplicate challenge `id` across units → rejected by
   `SwePackSchema`.
2. RED: duplicate `unitId` → rejected.
3. RED: `source_status` anything but `DRAFT` (esp. `OFFICIAL`) →
   rejected by schema.
4. RED: missing/empty `provenance` → rejected.
5. RED: code-cloze `correctOption` outside `options` → rejected;
   concept-mcq `correctIndex` out of range → rejected.
6. RED: candidate staged under `docs/evidence/` is NOT imported by the
   shipped runtime (`runtime.ts` sources list unchanged) — mirrors the
   `not-shipped` check.
7. GREEN: seed starter pack validates with zero errors; provenance
   names DRAFT + human-review requirement.

Each red test is written to FAIL against a naive loader first (run
against the unvalidated JSON import), then pass through
`validateSwePackSources()` — red→green recorded in evidence.

## 7. Fail-closed drill runtime plan (reuse, no fork)

NEW `src/domain/swe/runtime.ts` — line-for-line behavioral mirror of
`src/domain/language/runtime.ts` (all bodies inspected), over the
validated SWE pack(s):

- `getSweChallengesForLevel(level)` → `[]` on unknown level.
- `getSweChallengesForUnit(unitId)` → `[]` on unknown unit.
- `getSweChallengeById(id)` / `getSweUnitIdForChallenge(id)` /
  `getSweUnitIdForLexeme(lexemeId)` → `undefined` on unknown id.
- No `fs`, no Zod in runtime; shipped JSON pre-validated by CI
  (`validation.ts`), mirroring the `runtime.ts` header contract.
- Review adapter: mirror `lib/germanReview.ts` fail-closed throws —
  `submitSweReview` throws on unknown challenge id
  (`[SWE REVIEW ERROR] Unknown challenge id: …`), loader throws on
  unit-less lexeme; local durable queue drains ONLY through
  `Database.governedWrite` (Constitution Article III; B8 facade is the
  only write path — no `getSupabaseClient`, no `.from()` in feature code).
- Drill screen: extend the `screens/language/LanguageDrillScreen.tsx`
  pattern (due-count + empty state at line 197) — unknown/empty drill
  set renders the no-due empty state, never fabricated questions
  (same honesty rule as B7 `notCovered`).

## 8. Exact file plan for implementation (next sprint)

1. **NEW** `src/domain/swe/schema.ts` (§4).
2. **NEW** `src/domain/swe/validation.ts` (§4).
3. **NEW** `src/domain/swe/runtime.ts` (§7).
4. **NEW** `src/domain/swe/packs/swe-foundations-starter.json` (§5).
5. **NEW** `tests/domain/swe/pack.test.ts` (§6, incl. staged-candidate
   not-shipped check).
6. **NEW** `lib/sweReview.ts` (review adapter, §7) — ONLY via facade.
7. Drill UI wiring (screen/route) — lazy route mirroring
   `app/language/drill.tsx` (outside entry chunk).
8. **EDIT** CI pack-validation step (mirror `runtimeValidation.ts` /
   `validation.ts` gate) to include `src/domain/swe/packs/*.json`.
9. Evidence: `docs/evidence/<date>-swe-b4.md` + `STATUS.md` +
   `CHANGELOG.md` + sprint entry.

Explicitly OUT of scope: B3 edges, B5 picker/roadmap/quiz wiring, B2
implementation itself, any portal or facade change, hosted proofs (B10).

## 9. Acceptance (implementation sprint must show all green)

Per backlog B4: **validated pack (schema + adversarial red controls) +
drill runtime failing closed on unknown level/unit/id.**

- [ ] Seed starter pack passes `validateSwePackSources()` with 0 errors;
      DRAFT provenance present and surfaced, never OFFICIAL.
- [ ] All 7 red-control tests red→green recorded (naive-loader fail
      first, validated pass after).
- [ ] `getSweChallengesForLevel/Unit` return `[]` on unknown input;
      `getSweChallengeById`/`getSweUnitIdForChallenge` return
      `undefined`; covered by tests mirroring `pack.test.ts`
      unknown-unit/id cases.
- [ ] `submitSweReview` throws on unknown challenge id; review writes
      go only through `Database.governedWrite` (boundary validator 0).
- [ ] Zero copyrighted text: provenance + structure-only self-check in
      evidence (titles from B2 `swe.ts` + original prompts only).
- [ ] Full green gate: `npm run typecheck` (0), `npm run lint` (0),
      `npm test`, `node scripts/architecture/validate_boundaries.js`
      (0), `node scripts/qa/qa_runner.js`, `npm run build`;
      `STATUS.md` + `CHANGELOG.md` + sprint entry + `docs/evidence/`.
