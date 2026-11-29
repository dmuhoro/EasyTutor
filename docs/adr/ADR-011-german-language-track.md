# ADR 011: German language track (learnable subject, not UI locale)

**Status:** Accepted for implementation scope 2026-11-29 (content provenance remains DRAFT until reviewed).
**Owner goal:** daily self-study of German for an Automotive Engineering diploma graduate targeting a German Ausbildung by August 2027.

## Context

EasyTutor has no German product data anywhere in live source. The only language-adjacent
mechanisms are:

- UI locale packs `en`/`sw`/`fr` (`src/locales/index.ts:3-34`), with **no screen-level
  locale selector** (`docs/design/stitch/README.md:139`) — translating the interface does
  not teach a language;
- `hs-english` / `hs-kiswahili` as *school subjects* (`constants/subjects.ts:23-24`), not as
  self-directed language courses;
- an existing spaced-repetition engine and Home due-review surface
  (`lib/spacedRepetitionEngine.ts:86-132`, `screens/tabs/index.tsx:137-141,479-505`);
- a curriculum-pack registry with one bundled, DRAFT pack
  (`lib/curriculum/runtime.ts:21-23`, `lib/curriculum/packs/kenya-tvet-automotive.json:15`).

An external blueprint proposed a new SM-2 engine, a new streak table, a `data/curriculum/`
JSON file, and a new TTS dependency. Source inspection showed these would duplicate shipped
systems or create dead, unreachable data. See `docs/evidence/S101-blueprint-triage.md`.

## Decision

1. **German is a learnable subject, not a locale.** Add a `self_directed` subject with a
   stable id (`sd-german`) to the canonical source of truth `constants/subjects.ts`, with
   topics in `constants/topics.ts` using the `{subject_id}:{topic-slug}` convention. It
   flows automatically into `SUBJECTS_LIST` (`lib/subjects.ts:23-34`). No new
   `learning_mode` value is introduced: `portalFromMode('self_directed')` already resolves
   to `knowledge_explorer` (`src/domain/learning/portal.ts:8-14`).
2. **Content is a validated pack with honest provenance.** Language exercises live in a
   validated pack under the pack registry pattern (`lib/curriculum/schema.ts`,
   `lib/curriculum/registry.ts`), consumed by a real route. `source_status` is `COMMUNITY`
   or `DRAFT` — never `OFFICIAL` without human-reviewed provenance. Exercises are
   deterministic word-bank / article-cloze / context-MCQ cards; no AI call is required to
   practice.
3. **A German UI locale (`de`) is explicitly out of scope here.** It is a separate concern
   with a full 662-key parity requirement (`tests/locales.coverage.test.ts:10-31`) and no
   shipped selector; shipping it alone would be a false capability claim. All new German
   drill strings go into the existing `en`/`sw`/`fr` packs through `t()`.
4. **Reuse the one spaced-repetition engine.** German lexemes become
   `RetentionProfile` rows (`level: 'subtopic'`, `subjectId: 'sd-german'`,
   `subtopicId: lexeme id`) scheduled by `scheduleReview` / `recordReview`
   (`lib/spacedRepetitionEngine.ts:45-51,110-132`) and surfaced on Home. No second SM-2
   implementation, no `user_lexeme_srs` table, no `user_language_streaks` table — streak
   fields already exist on `profiles` (`20260915_governed_cloud_sync.sql:70-71`).
5. **Governed persistence only for new writes.** Existing direct-Supabase calls in
   `lib/spacedRepetitionEngine.ts:180-183,209-211` and `lib/habits.ts:8-12,30-33` are legacy
   exceptions, not a pattern to copy. New German writes go through
   `Database.governedWrite` (`src/infrastructure/database/index.ts:144-160`) after the
   table's real shape is proven with `supabase db reset --no-seed`. If
   `learning_retention_profiles` cannot support an idempotent governed upsert, add a
   forward-only unique-constraint migration; never silently fall back to a local-only
   progress store.
6. **Grounded quizzes and fail-closed AI.** Hosted AI remains optional: it may explain a
   missed item through `lib/ai/reliability.ts`, but with no retrieved German source the
   existing guard forces `notCovered: true`
   (`src/intelligence/pipelines/pipelineExecutor.ts:171-182`) and the drill shows the
   pack's `grammarNote`. Provider/cap failures never invent an answer
   (`supabase/functions/ai-proxy/handler.ts:19-24`).
7. **Reminders are deferred and blocked.** Push notifications require native permissions and
   a device walkthrough; no device is attached. They stay out of the core loop and are
   recorded as a blocked owner/device item, not an engineering backlog item.

## Consequences

- The lazy drill route and pack must stay out of the entry chunk; the unchanged budgets are
  450,000 B gzip entry / 733,000 B login (`perf-budget.json:3-6`). Sprint 66 showed a naive
  canonical-state projection breaching the login budget; Sprint 81 succeeded only through
  one shared hook.
- Adding tests requires updating the exact suite ratchet in `AGENTS.md` and CI in the same
  change (`121 files / 646 tests` baseline).
- Any new governed table would require registration in `tableGovernance.ts`, the RLS
  hardening migration, and the 247-assertion RLS matrix; the map alone is not a gate.
- README, CHANGELOG, STATUS and sprint/evidence files move with each behaviour change;
  no readiness row is promoted without a green CI run on the exact SHA, and no tag or
  release without the owner's exact instruction.
