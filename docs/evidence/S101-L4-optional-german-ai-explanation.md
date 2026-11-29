# Sprint 101 L4 — opt-in German AI explanation with explicit source

**Date:** 2026-11-29 · **Commit scope:** one concern — optional explanation rail and fail-closed labels.
**Branch:** `feat/daily-german-learning`, base `160d45f`.

## What changed

- `lib/germanExplanation.ts`: new opt-in adapter. The only model entry point is
  `executeWithReliability<string>` from `lib/ai/reliability.ts`, with `timeoutMs: 8000`,
  `retries: 1`, `fallbackPlaceholder` set to the pack `grammarNote`, and `context.feature:
  'explanation'` including the subject id and challenge id. The prompt is grounded in the
  pack note plus the learner's own answer; it forbids official-syllabus, citation, fluency,
  exam and visa claims.
- Every non-success result (`DAILY_LIMIT`, `RATE_LIMITED`, `OFFLINE`, empty output, thrown
  wrapper error) returns the validated pack `grammarNote` with `source: 'pack'`,
  `success: false` and a machine-readable `errorCode`. No raw network detail is surfaced.
  Successful answers are labelled by the rail that actually answered: `ai_hosted`,
  `ai_local` or `ai_cache`.
- `screens/language/LanguageDrillScreen.tsx`: the AI button renders only after a check, is
  explicitly marked optional and disabled while a request is in flight, and shows the real
  source label next to the answer. Core practice never waits on the AI call.
- `src/locales/{en,sw,fr}.json`: six keys per pack for the button, working state and four
  source labels. Non-English copy is DRAFT.
- `tests/flows/germanExplanation.flow.test.ts`: four flow assertions on the real adapter
  boundary (grounded prompt and config, rail-to-label mapping, all fail-closed codes, empty
  and thrown outputs).
- `tests/screens/language-drill.test.tsx`: two real-screen assertions (opt-in visibility and
  hosted label, pack fallback label on `DAILY_LIMIT`).
- Exact suite ratchet moved to **125 files / 672 tests** in `AGENTS.md` and
  `.github/workflows/ci.yml`.

## Red → green controls

- **Fail-open control:** changed `packFallback` to report `source: 'ai_hosted'` and
  `success: true`. The real flow test failed with
  `"source": "ai_hosted", "success": true` where `pack`/`false` were required. Restored →
  passed.
- **False-label control:** made the screen label always say `AI explanation: hosted tutor`.
  The real drill-screen test failed to find `Pack grammar note: AI unavailable (DAILY_LIMIT)`.
  Restored → passed.
- No matcher, threshold, timeout or budget was weakened to go green.

## Gate results (fresh local runs)

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS — 0 errors |
| `npm run lint` | PASS — 0 errors (131 pre-existing warnings) |
| `npm test` | PASS — 125 files / 672 tests |
| `node scripts/architecture/validate_boundaries.js` | PASS — 0 violations |
| `npm run lint:cycles` | PASS — 0 errors (13 existing orphan warnings) |
| `npm run check:i18n` | PASS — 87 shipped screen files, 0 violations |
| `npm run check:no-raw-hex` | PASS — 329 shipped source files, token-only |
| `node scripts/qa/qa_runner.js` | PASS — all systems verified |
| `npm run build` | PASS — Expo web export |
| `npm run perf:budget` | PASS — 447,244 B gzip / 450,000 B; 1,694,172 B raw / 1,750,000 B; 42 chunks |
| `npm run perf:login-route` | PASS — 676,800 B / 733,000 B |
| `npm run e2e:full` | PASS — 5/5 against the real local Supabase harness |

The e2e run supplied local `.env.local` values to the harness through process environment
variables only. No credential, token, learner datum or live value was printed or committed.

## SAFE NOW / BLOCKED / NOT CLAIMED

- **SAFE NOW:** `npm test -t 'Optional German AI explanation'` and the drill-screen test prove
  the wrapper is used, the prompt is grounded, and every refusal path returns the pack note
  with an honest label. Core practice completes without an AI call.
- **BLOCKED:** a live hosted-model explanation remains owner/setup-blocked; no proxy key or
  deployed edge function was exercised here.
- **NOT CLAIMED:** no fluency, exam, visa or official-syllabus outcome; no German voice
  availability; no device reminder; no CI URL, tag or release.
