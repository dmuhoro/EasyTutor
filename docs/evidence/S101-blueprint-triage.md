# Sprint 101 — external German-engine blueprint: source triage

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_101_german_daily_learning_spec.md`
**Method:** read-only source inspection in the new worktree at `98d6bac` (`main`).
**No gate was run in this session: `node_modules` is absent.** All statements below are
code citations, not test results or CI claims.

## Commands and observations

| Command | Observation |
|---|---|
| `git fetch origin --tags && git rev-parse --short main origin/main` | both `98d6bac`; `git log -3 --oneline main` shows the Sprint 100 ledger/check-email/staging commits. `STATUS.md:43` still quotes `7e2838d` — stale by three commits. |
| `git worktree add -b feat/daily-german-learning … main` | created clean worktree at `/home/daniel-muhoro/workspace/projects/easytutor-german`, HEAD `98d6bac`; the original worktree's uncommitted README edit was not touched. |
| `test -d node_modules` | absent. `npm ci` is required before any gate; `--legacy-peer-deps` is not justified by evidence. |
| repo-wide grep `German|Deutsch|german|deutsch` | only one false positive in an archived bundled Stripe JS file. No live German data, locale, subject or topic exists. |

## Blueprint claims checked against source

| External blueprint claim | Verified reality | Consequence |
|---|---|---|
| "Expo SDK 55 / add `expo-speech`" | `package.json:65,76` = Expo `~57.0.31`, `expo-speech ~57.0.3`; `lib/tts.ts:1-18` already wraps it. | No new dependency. Need `language: 'de-DE'` and an honest web fallback; offline voice availability is unproven. |
| "`data/curriculum/de-kfz-starter.json`" | No `data/` tree. Packs live in `lib/curriculum/packs/`; schema at `lib/curriculum/schema.ts:43-54` requires `country`, `level`, `board`, `subjects`, `topics`, `source_status`, `version`. | Proposed JSON would be unreachable dead data — a false capability. |
| "New SM-2 `user_lexeme_srs`" | `lib/spacedRepetitionEngine.ts:39,45-51,86-92,110-132` already owns stages, due selection and review recording; Home renders real due reviews at `screens/tabs/index.tsx:137-141,479-505`. | A second scheduler creates divergent progress; Constitution Art. II §1 requires one deterministic aggregation layer. |
| "New `user_language_streaks` table" | `profiles` already carries `current_streak`, `streak_days`, `streak_freezes` (`20260915_governed_cloud_sync.sql:70-71`); `lib/streaks.ts`, `lib/habits.ts` exist. | Duplicate streak source of truth. No new streak table. |
| "Register both tables in `tableGovernance.ts`" | `tests/infrastructure/tableGovernance.test.ts:33-58` parses `20261104_rls_hardening.sql` and asserts agreement; CI runs a 247-assertion RLS matrix. | Map registration alone is not a gate. New tables require migration + governance + matrix evidence. |
| "Project due cards into canonical learner state" | Sprint 66 naive projection breached the unchanged 733,000 B login budget (`STATUS.md:103`); Sprint 81 worked through one hook (`STATUS.md:86`); CI entry budget failed once at 450,028 B (`STATUS.md:64`). | Lazy route + one shared hook only; no budget raise. |
| "Offline de-DE TTS" | `lib/tts.ts:3-9` has no language parameter or fallback; `Speech.speak` behaviour on web/offline is not proven here. | Claim only a labelled fallback; no offline voice claim without device proof. |
| "AI near-miss grading" | Hosted rail is owner-blocked (`STATUS.md:101`), daily cap 200 (`supabase/functions/ai-proxy/handler.ts:19-24`). | Optional explanation only; deterministic `grammarNote` is the fail-closed default. |
| "German via `LANGUAGES` in setup wizard" | `screens/setup-wizard/index.tsx:65-69` is an interface-language preference written to plain `TEXT` (`20260529_setup_wizard_preferences.sql:16-23`); no `de.json`, no selector. | Would be a false capability. German needs a subject + content + route. |
| "German quiz via prompt injection" | `pipelineExecutor.ts:171-182` forces `notCovered: true` with zero retrieved chunks; `screens/practice/index.tsx:125-127` refuses to show invented questions. | Requires real ingested German source plus a scope decision. |
| "`OFFICIAL` pack" | Schema accepts the enum string (`lib/curriculum/schema.ts:52`) and the badge asserts it to learners (`screens/high_school/[subject]/topics.tsx:21-28`). | Only reviewed provenance may claim OFFICIAL; ship DRAFT/COMMUNITY. |
| "New `learning_mode: 'german'`" | `portalFromMode` (`src/domain/learning/portal.ts:8-14`) and `assertPortalType` (`portalFilters.ts:20-26`) fail closed. | No new mode; use `self_directed` → `knowledge_explorer`. |

## Stitch context (answer to the owner's first question)

`docs/design/stitch/coverage.json` (35 slugs) + `tests/design/stitchCoverage.test.ts`:
**17 `WIRED-LIVE`, 18 `WIRED-PARTIAL`, 0 `UNWIRED`, 0 `DEAD`**. The gate checks that a slug
maps to an existing, non-archived product target; it does **not** check pixel parity. The
locale variants (French/Kiswahili) are packs only — no screen selects them
(`docs/design/stitch/README.md:139`). This sprint does not change any Stitch claim.

## Not claimed

- No code, commit, push, PR, tag or release was made in this session.
- No gate result, CI run URL, device walk, APK build, live AI call or readiness promotion.
- No claim that the app can confer B1/B2 fluency, exam success or visa eligibility.
