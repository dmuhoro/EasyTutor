# Sprint 101 L1 — German subject and validated language pack

**Date:** 2026-11-29 · **Commit scope:** one concern — subject identity + content pack on a real path.
**Branch:** `feat/daily-german-learning`, base `50e7147` (Stage 0 governance commit).

## What changed

- `constants/subjects.ts`: added `sd-german` as a `self_directed` subject.
- `constants/topics.ts`: added five German topics (A1 survival/workshop, A2 daily life, B1 diagnostics, B2 workplace).
- `src/domain/language/schema.ts`: Zod discriminated union for `word_bank`, `article_cloze`, `context_mcq`; pack-level duplicate-ID guard; CEFR levels A1–B2.
- `src/domain/language/validation.ts`: build/CI validation boundary, no browser-runtime Zod import.
- `src/domain/language/runtime.ts`: browser-safe exact-JSON runtime with fail-closed lookups.
- `src/domain/language/packs/de-a1-b1-workshop.json`: 12 COMMUNITY exercises (10 A1, 2 B1) with deterministic `lexemeId`s, grammar notes, and `de` TTS text.
- `tests/domain/language/pack.test.ts`: 7 tests exercising the real subject derivation, pack validation, provenance, deterministic IDs, fail-closed queries, challenge variety, and runtime boundary.
- `AGENTS.md` / `.github/workflows/ci.yml`: exact suite ratchet updated from 121/646 to **122 files / 653 tests**.
- `README.md`: corrected the stale "12 KCSE subjects" claim to 14 and described the German subject honestly (COMMUNITY pack, not a UI locale).

## Red → green control

- **RED:** temporarily changed the pack's `source_status` from `COMMUNITY` to `OFFICIAL`; `npx vitest run -c vitest.config.js tests/domain/language/pack.test.ts` failed with `expected 'OFFICIAL' to be 'COMMUNITY'` (1 failed / 6 passed).
- **GREEN:** restored `COMMUNITY`; targeted run passed 7/7; full suite passed 653/653.

## Gate results (fresh local runs, no CI claim)

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS — 0 errors |
| `npm run lint` | PASS — 0 errors (131 pre-existing warnings) |
| `npm test` | PASS — 122 files / 653 tests |
| `node scripts/architecture/validate_boundaries.js` | PASS — 0 violations |
| `npm run lint:cycles` | PASS — 0 errors (13 existing orphan warnings) |
| `npm run check:i18n` | PASS — 85 files, 0 violations |
| `npm run check:no-raw-hex` | PASS — 325 files, token-only |
| `node scripts/qa/qa_runner.js` | PASS — all systems verified |
| `npm run build` | PASS — Expo web export, 43 route chunks |
| `npm run perf:budget` | PASS — 446,877 B gzip / 450,000 B; 1,692,694 B raw / 1,750,000 B; 41 chunks |
| `npm run perf:login-route` | PASS — 674,662 B / 733,000 B |

## Not claimed

- No CI URL, merged-SHA proof, device walk, APK, hosted-AI explanation, reminder delivery or tag/release.
- `OFFICIAL` provenance, B1/B2 fluency, exam success or visa outcomes.
