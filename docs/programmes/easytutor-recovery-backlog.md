# EasyTutor Recovery Backlog — B1–B10 (read-only compilation, no code/DB/secret touched)

**Sources:** [readiness audit](../audits/easytutor-2027-readiness-audit.md) §9–§10 (original definitions),
[B1 spec](../implementation/B1-hosted-canonical-data-repair.md),
[B7 spec](../implementation/B7-synthetic-fallback-removal.md),
[B1 verification](../evidence/2026-12-07-b1-hosted-verification.md).
**Rule:** status below is inferred from source files read this session, never from memory; live-hosted facts are quoted only where a dated evidence file observed them.

## Backlog table

| # | Item | Status | Depends on |
|---|---|---|---|
| B1 | Canonical rows + hosted `20261205/06/07` | **Verified on production 2026-12-08** (16/47, canonical FKs) — no write needed | — |
| B2 | SWE taxonomy + stable-UUID seed | Not started, pattern exists | B1 |
| B3 | SWE skill-graph edges + bank | Not started, pattern exists | B2 |
| B4 | SWE packs, lessons, drills | Not started, precedent exists | B2, B3 |
| B5 | SWE picker→roadmap→quiz wiring | Not started, precedent exists | B2–B4 |
| B6 | `project_submissions` + RLS + UI | Missing, new slice | B1 |
| B7 | Remove executor fallbacks | **DONE (v1.20.2)** — fallbacks deleted, prefetch gated; red→green + full gate | — |
| B8 | Legacy `.from()` → facade | Not started, 3 call sites | None |
| B9 | Offline-cache caller wiring | Unconfirmed, needs trace | None |
| B10 | Hosted proof + live URL + device | Canonical data done; quiz-write + device still blocked, owner-gated | B1, B7 |

## Original definitions (audit §9, verbatim scope)

- **B1:** seed `sd-*` canonical rows + confirm/apply hosted `20261205/20261207` (unblocks quiz writes).
- **B2:** SWE taxonomy + seed, stable UUIDs, dual registry (automotive `20261206` pattern).
- **B3:** SWE skill-graph edges + diagnostic bank (math/physics bank pattern → `runSubjectJourney`).
- **B4:** packs/lessons/drills (ADR-011 validated-pack pattern + fail-closed drill runtime).
- **B5:** wire picker/roadmap/quiz chain for SWE topics (`routeTopicId`/`resolvedTopicId` → QuizEngine + `addQuizScore`).
- **B6:** `project_submissions` table + RLS + UI — genuinely new; only evidence dimensions + a placeholder doc exist.
- **B7:** neutralize `pipelineExecutor` fallback path or prove unreachable + confirm `questionBank` sample-only.
- **B8:** migrate legacy `.from()` callers (`lib/progress.ts`, `lib/quizProvider.ts`, `lib/api.ts`) to the facade.
- **B9:** prove offline-cache caller wiring (`offlineLessonCache/ReasoningCache/InferenceEngine/localCognitiveStore` — existence confirmed, callers untraced).
- **B10:** hosted quiz-write proof (creds-gated) + Vercel rebuild live-URL + on-device check.

## Acceptance criteria per item

- **B1:** migration list shows all three applied; hosted counts 16 subjects / 47 topics (or owner-signed new counts); all 5 FKs reference canonical tables (constraint-def proof); email-loop smoke green; evidence records counts + DDL only.
- **B2:** `TAXONOMIES` entry + seed migration, idempotent re-runs, tests lockstep with `automotiveTopicId`-style derivation.
- **B3:** edges load through `prerequisites.ts` (`findGaps`/`paths`); diagnostic gaps drive starting skills in a journey test.
- **B4:** validated pack (schema + adversarial red controls) + drill runtime failing closed on unknown level/unit/id.
- **B5:** end-to-end navigation carries a real canonical `topicId`; completed quiz persists against it (local proof first, hosted after B1).
- **B6:** governed table + RLS matrix assertions (owner/cross-owner) + UI surfacing submissions; portfolio readable from governed data.
- **B7:** `fallbackOutput`/`fallbackQuestion`/`fallbackSingleQuestion` grep-clean in `src/`; three red→green tests (chunks + broken AI → honest uncovered; `quiz_generation` empty AI → `[]`; empty text → `''`/throw); prefetch checks `notCovered`; both live screens show error/`notCovered`, never a fabricated question.
- **B8:** zero feature-code `.from()` outside facade/`Database`; boundary validator 0; full suite green.
- **B9:** caller trace per cache (or wiring fix + test); offline quiz/lesson path proven against a real screen test.
- **B10:** hosted quiz write read back from `quiz_sessions`/`user_progress`; production URL + manifest + entry JS `200` post-rebuild; device walk recorded.

## Claim classification (from the B1 verification report)

**Source-confirmed (read this session):** production project identity records agree (`linked-project.json` ref `iypoln…` = evidence docs = `config.toml` project_id; no conflicting ref in lib/src/app.json/vercel.json); migration file contents (63 INSERT tuples = 16 + 47; `20261206` the only canonical seed; no `sd-*` seed; upsert asymmetry; `20261207` fail-closed repoint of 5 FKs); `pipelineExecutor.ts:148/156/194-196` fallbacks present with `quiz_question_generation` live via `tabs/quiz` + `practice`, `quiz_generation` callerless in UI, prefetch missing the `notCovered` check; duplicate-engine inventory; staging has no token and never ran.

**Production-confirmed (2026-12-08, read-only, this programme):** `supabase migration list --remote` shows `20261205/20261206/20261207` applied on `easytutor`; public-read REST counts `subjects` 16 / `topics` 47 (all `UNI-AUTO-*`, 0 `sd-*`), `legacy_subjects` 8 / `legacy_topics` 13; owner SQL confirms all five domain FKs reference canonical `subjects`/`topics`. Hosted email core loop green 2026-12-05. So B1's data state is **verified, not assumed** — see `docs/evidence/2026-12-07-b1-hosted-verification.md`.

**Earlier production-confirmed (quoted, superseded where contradicted):** `20261205` applied 2026-12-05 with post-apply `200`s; `20261206` + `20261207` remote timestamps observed 2026-12-07 (nothing pushed); canonical tables empty + FK on `legacy_*` as of 2026-12-05 (now resolved). Local fresh-db 16/47 with canonical FKs.

**Still blocked:** hosted quiz-write proof (no production test user); staging state (no token — correctly untouched); on-device checks (no device); Groq *functional* proof (secret name `GROQ_API_KEY` and `ALLOWED_ORIGINS` incl. `https://easytutor-ten.vercel.app` are confirmed present 2026-12-08 — only an authenticated production JWT is missing, so this is the same test-user blocker, not a missing key/origin).

## Product decisions

- **D1 (decided 2026-12-08):** Software Engineering is canonically `UNI-SWE-*` in the `university` portal, cross-linked to the `knowledge_explorer` free-form rail; `knowledge_explorer` keeps `sd-*` packs (German, CS Pro). The SWE seed is a separate future migration, never guessed. Automotive and SWE are rows + prerequisite edges in the one shared engine, not new engines.

## Recommended order

**B1 and B7 are DONE (verified).** Next: **B2 → B3 → B4 → B5 → B6** (SWE under `UNI-SWE-*`) → **B8/B9** (either order) → **B10** (owner-gated: hosted quiz-write, Vercel live URL, device).
