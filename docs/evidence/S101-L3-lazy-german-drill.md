# Sprint 101 L3 — lazy German drill, tokens, i18n and tutor handoff

**Date:** 2026-11-29 · **Commit scope:** one concern — learner-facing drill UI and real handoff.
**Branch:** `feat/daily-german-learning`, base `5ea5a54`.

## What changed

- `app/language/drill.tsx`: lazy route wrapper; the drill screen and pack stay out of the entry chunk.
- `screens/language/LanguageDrillScreen.tsx`: word-bank, article-cloze and context-MCQ rendering from the
  validated pack, with deterministic due-item ordering, explicit sign-in state, pack provenance label,
  queued-sync count, `de-DE` speech request with labelled text fallback, and an "Explain in Tutor"
  handoff built from the learner's own answer and the pack `grammarNote`.
- `screens/tabs/index.tsx`: Home quick action routes to `/language/drill`.
- `screens/tutor/session.tsx`: consumes `prefill` as an editable composer draft. It is never a
  retrieved citation and never a fabricated answer.
- `lib/tts.ts`: additive `language` and `onUnavailable` options; the one-argument
  `voiceTutor` call remains compatible. A request accepted by the platform is not a claim that an
  offline German voice exists.
- `src/locales/{en,sw,fr}.json`: 14 drill keys in all three packs; non-English copy is DRAFT.
- `tests/screens/language-drill.test.tsx`, `tests/screens/phase2-tutor-session.test.tsx`,
  `tests/screens/home-today.test.tsx`, `tests/smoke/routes.smoke.test.tsx`: six new assertions plus the
  new route's dynamic smoke case. Exact suite ratchet moved to **124 files / 666 tests** in
  `AGENTS.md` and `.github/workflows/ci.yml`.

## Red → green controls

- **Prefill red:** removed the `useEffect` that copies `params.prefill` into the composer; the real
  tutor-route test failed (`expected undefined` to be the prefill). Restored → passed.
- **Voice red:** changed `GERMAN_VOICE` to `en-US`; the real drill test failed the `de-DE` matcher
  with one speech call recorded. Restored → passed.
- **Home red:** removed the German quick action; the real Home test failed to find the action and
  never saw `/language/drill`. Restored → passed.
- No matcher, threshold, timeout or budget was weakened to go green.

## Gate results (fresh local runs)

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS — 0 errors |
| `npm run lint` | PASS — 0 errors (131 pre-existing warnings) |
| `npm test` | PASS — 124 files / 666 tests |
| `node scripts/architecture/validate_boundaries.js` | PASS — 0 violations |
| `npm run lint:cycles` | PASS — 0 errors (13 existing orphan warnings) |
| `npm run check:i18n` | PASS — 87 shipped screen files, 0 violations |
| `npm run check:no-raw-hex` | PASS — 328 shipped source files, token-only |
| `node scripts/qa/qa_runner.js` | PASS — all systems verified |
| `npm run build` | PASS — Expo web export |
| `npm run perf:budget` | PASS — 447,154 B gzip / 450,000 B; 1,693,859 B raw / 1,750,000 B; 42 chunks |
| `npm run perf:login-route` | PASS — 676,431 B / 733,000 B |
| `npm run e2e:full` | PASS — 5/5 after local `.env.local` values were exported as `E2E_*` |

The first `npm run e2e:full` attempt failed closed at the harness pre-condition because
`E2E_SUPABASE_URL` was empty; no app assertion ran. The green run supplied the local values through
process environment variables only; no key, token or live value was printed or committed.

## Not claimed

- No offline German voice availability, device voice walk, hosted-AI explanation, CI URL, APK, tag
  or release.
- No reminder toggle or notification delivery: ADR-011 keeps L5 blocked until device and owner
  proof exist.
- No source-status promotion: the pack remains `COMMUNITY`, not official.
