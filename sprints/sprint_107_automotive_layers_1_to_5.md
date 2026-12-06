# Sprint 107 — Automotive Engineering Layers 1–5 implementation (University portal)

**Date:** 2026-12-06
**Status:** IMPLEMENTED — full local green gate (typecheck 0, lint 0/0, 151 files / 818 tests, boundaries 0). Hosted migration push + on-device verification remain blocked as recorded below.
**Spec:** [`sprint_106_automotive_curriculum.md`](sprint_106_automotive_curriculum.md) (Layers 0–5, decisions, real boundaries).

## What this sprint built

The Layer 0 spec is now a working product path. A learner opens the
University portal → School of Automotive Engineering → Core/Basic Units →
unit → module (topic) picker → roadmap → quiz, and the quiz result persists
against a real canonical `topicId`. Private PDF/DOCX imports stay on-device
and quiz generation is grounded in the learner's own chunks under a
provenance gate that can never route private content to the hosted rail.

## Layer 1 — Curriculum structure (committed data, no copyrighted text)

- `src/knowledge/taxonomies/automotive.ts` (new): single source — 16 units
  (12 core + 4 basic), curated module titles, `AUTOMOTIVE_SCHOOL`,
  `automotiveTopics()` / `automotiveTopicId()` (deterministic
  `stableHashId('<subject>|<module>')` UUIDs, RFC-4122 v4 shape).
- Wired into both registries: `src/knowledge/taxonomies/curriculum.ts`
  (what the UI renders) and `src/knowledge/taxonomies/index.ts` (what
  `validateCanonicalID` checks). `source_status` stays `DRAFT`; the UI
  badges it via the `automotiveDraftBadge` locale key (en/sw/fr).
- `constants/subjects.ts` + `constants/topics.ts`: the same 16 units and
  module titles under identical ids/titles, so a library import tagged in
  the picker carries the exact `taxonomy_scope` the quiz grounding retrieves
  on. Titles are factual index terms, never textbook prose.
- `supabase/migrations/20261206_automotive_curriculum_seed.sql`: seeds the
  same structure into canonical `subjects`/`topics` (16 subjects, 48 topics),
  transactional, idempotent (`ON CONFLICT (id) DO UPDATE` + unique
  `(subject_id, title)` index). NOT yet applied to hosted (needs consent).
- `tests/knowledge/automotiveCurriculum.test.ts`: 11 lockstep tests —
  registries, counts, DRAFT status, UUID determinism, seed-migration drift
  (every id/title embedded), library-taxonomy parity.

## Layer 2 — FK repoint (additive, idempotent, transactional)

- `supabase/migrations/20261207_automotive_fk_repoint.sql`: repoints
  `quiz_sessions` / `user_progress` (`subject_id`, `topic_id`) and
  `profiles.preferred_subject_id` from `legacy_*` to canonical
  `subjects`/`topics`. Drops only legacy FKs on the exact column, adds the
  canonical FK with the original `ON DELETE` behaviour, re-runs as a no-op.
  Legacy comparison uses `to_regclass('public.legacy_*')` (exact, no
  search-path dependence). Fails closed: unexpected legacy references abort
  the transaction instead of being silently accepted. NOT yet applied to
  hosted (needs explicit consent).

## Layer 3 — Quiz writes persist (real boundary)

- New module picker: `screens/university/[course]/topics.tsx` +
  `app/university/[course]/topics.tsx`, registered in
  `app/university/_layout.tsx` (route count 44 → 45 in
  `tests/smoke/routes.smoke.test.tsx`). `school-details.tsx` routes
  automotive courses to the picker (others keep the direct route);
  non-automotive courses show no empty picker.
- `roadmap.tsx` reads `topicId` from route params and passes it into
  `generateStudyRoadmap` and the quiz navigation; `quiz.tsx` resolves
  `routeTopicId ?? storeTopicId` and passes it to both `QuizEngine` and
  `addQuizScore`. `resolveTopicIdOrThrow` still refuses unresolvable writes.
- Tests: `tests/flows/universityAutomotive.flow.test.ts` (persist + fail
  closed), `tests/screens/universityAutomotivePicker.test.tsx`,
  `tests/screens/universityAutomotiveQuiz.test.tsx`.

## Layer 4 — Local document picker/extractor

- `lib/documentExtraction.ts` (new): on-device extraction — `.txt`/`.md`/`.csv`
  via UTF-8 decode; `.docx` via `fflate` unzip + `w:t` run concatenation
  (pure JS); `.pdf` via lazily-imported `pdfjs-dist` (never in the entry
  chunk) with the worker served from `public/pdf.worker.min.mjs`.
  Typed `DocumentExtractionError`, never an empty-string import, fail closed
  on native binary formats (`native_unavailable` + paste fallback).
- `scripts/sync-pdf-worker.mjs` copies the worker into `public/` on
  install/dev/build (`sync:pdf-worker`, `prestart`, `preweb`, `prebuild`);
  the artifact is gitignored and eslint-ignored (generated, not source).
- `screens/tabs/library.tsx`: the picker now accepts
  `.txt,.md,.csv,.pdf,.docx`, extracts locally (no bytes leave the device
  for this step), then flows through the existing `USER_PRIVATE` import.
- Deps: `pdfjs-dist`, `fflate` (both declared in `package.json`).
- Tests: `tests/lib/documentExtraction.test.ts`,
  `tests/lib/documentExtraction.native.test.ts`.

## Layer 5 — Provenance-gated hybrid AI + grounded quizzes

- `lib/ai/providerSelection.ts`: `ContentSensitivity = 'public' | 'private'`
  on `ProviderSelectionContext`. The gate is checked first and is absolute:
  `private` → `local_ollama` only (`local-only-private-content`), or
  `offline` (`offline-private-content-no-local`). A private request can never
  reach `hosted_proxy`, regardless of screen or action.
- `lib/ai/providerResolver.ts` + `lib/api.ts` (`askTutor` `opts`):
  provenance is decided by payload contents; callers carrying learner content
  pass `contentSensitivity: 'private'` explicitly, default is `public`.
- `lib/aiQuiz.ts`: `generateAIQuiz(Batch)` accept `grounding: { chunks }`;
  the prompt is built strictly from retrieved chunks, explanations carry
  deterministic `Sources:` citations via `buildCitation`, and any non-empty
  grounding forces the local rail (or offline refusal — private content is
  never sent ungrounded-to-hosted).
- `lib/quizProvider.ts`: `getQuizBatch` retrieves the learner's own chunks
  first (`retrieveRelevantChunks`, best-effort; failure → ungrounded generic
  with no private content in the request) and grounds generation when chunks
  exist. The hosted RPCs already return `USER_PRIVATE` chunks to their owner
  under any curriculum filter, so grounding works for imports tagged to any
  subject.
- Tests: `tests/flows/ai.provenanceGate.test.ts`,
  `tests/flows/quiz.grounding.test.ts`; orchestration contract updated for
  the new required context field (no weakened assertions).

## Gate-tooling fixes (own concerns, minimal)

- `eslint.config.mjs`: ignore the generated `public/pdf.worker.min.mjs`.
- `scripts/architecture/sourceRoots.js`: classify `.eden`/`.hg`/`.muse`/`.sl`
  as excluded runtime/VCS metadata (the validator demands explicit
  classification; these carry no shipped source).
- `tests/readiness/score.test.mjs`: `describe`-level 60s timeout — each case
  spawns fresh node processes and flakes past vitest's 5s default on a loaded
  box. Budget covers scheduling variance only; no assertion weakened.
  (Proven: full suite green at `--testTimeout=60000` before the fix, red at
  5s under load, green again after.)

## Verification (observed this session)

- `npm run typecheck`: 0 errors.
- `npm run lint`: 0 errors / 0 warnings.
- `npm test`: 151 files / 818 tests, all passing (full-suite green observed
  twice; intermediate single-test flakes under parallel load were proven
  timeout-scheduling, not assertions, via the `--testTimeout=60000` run).
- `node scripts/architecture/validate_boundaries.js`: 0 violations.
- QA runner / web export / secret guards: recorded in
  `docs/evidence/2026-12-06-automotive-layers-1-to-5.md` (pending at the time
  of this writing — filled before push).

## Still blocked (owner: Daniel)

- Hosted migrations `20261206`/`20261207` need explicit consent
  (`supabase db push --linked --yes`); canonical tables are still empty, so
  hosted quiz writes still resolve-fail until applied.
- Hosted quiz-write proof needs the test-user credential file regenerated
  (`/tmp/opencode/easytutor-live-user.json` is absent; never print secrets).
- Android device offline → native picker/extraction path and on-device Google
  OAuth stay unverified; deferred until all connection work lands.
- Groq functional proof needs an allowed origin/deployment or device; the
  hybrid degrades to local-only until then.
- Licensing review before any material is ever shared (Rajput/Bird/Car
  Hacker's Handbook, Confidential docs stay local-only).
