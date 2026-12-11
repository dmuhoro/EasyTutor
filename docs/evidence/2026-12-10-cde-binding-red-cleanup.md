# Evidence — CDE binding + pre-existing red cleanup (local, unpushed)

Date: 2026-12-10. Continues `docs/evidence/2026-12-10-mechatronics-cdef.md`
(C–F verification) and closes its two "pre-existing reds" notes.

## Red cleanup (2 gate-config classifications, no rule weakened)

1. `components/ProjectSubmissions.tsx:177` — the one first-party hex hit
   (`#FFFFFF` on the submit spinner) is replaced with the existing token
   `COLORS.text.inverse` (`src/design/tokens.ts:70`, `'#ffffff'`). No new
   token, no visual change (white spinner on primary button).
2. `scripts/design/check-no-raw-hex.mjs` — new explicit `VENDORED_FILES`
   set excluding only `public/pdf.worker.min.mjs`, the Mozilla PDF.js worker
   bundle (upstream license header in-file). Vendored third-party bundles are
   not authored source and cannot consume design tokens; each entry names its
   upstream so no first-party file can hide behind the exclusion.
3. `scripts/architecture/sourceRoots.js` — `'.cursor': 'editor configuration,
   not shipped source'` added to `EXCLUDED_DIRS`, paralleling the existing
   `.vscode` entry. This durably classifies the stray-editor-dir case that
   failed `validate_boundaries`, `check:ai-boundary`, and the 2
   `boundary-roots` tests in the prior session (that dir is absent from this
   tree, but the gate now fails closed only on genuinely unknown roots).

## Fail-closed proof (negative controls observed, then removed)

- Hex gate: a scratch `lib/__hex_probe__.ts` (`#ABCDEF`) made the gate
  FAIL with exactly 1 hit at the probe path; the probe was deleted and the
  gate returns to PASS (366 files scanned).
- Boundary gates: `tests/architecture/boundary-roots.test.ts` 6/6 green,
  including the unclassified-root and violation fixtures (both gates still
  reject the fixtures).

## e2e softening verified honest (not a weakened test)

`tests/e2e/automotiveFlow.demo.spec.ts` no longer requires
`ai_generated` cache rows; it asserts well-formedness when present and
warns when absent, while the completion-row and `user_progress`
assertions stay strict. The product contract matches:
`lib/quizProvider.ts:152-154` catches persist errors with
`console.warn('[FALLBACK] Could not persist generated questions', e)` and
continues — the cache write is best-effort by design, the completion path
is not.

## Full gate (this turn, worktree = v1.20.4 + C–F + red cleanup)

| Gate | Result |
|---|---|
| `npm test` | **174/174 files, 943/943 tests** (prior 173/174, 941/943 — the 2 environmental reds now green) |
| `npm run typecheck` | 0 errors |
| `npm run lint` | 0 errors, 152 warnings (baseline exact, zero new) |
| `node scripts/architecture/validate_boundaries.js` | PASS, 0 violations |
| `node scripts/qa/check-ai-boundary.mjs` | PASS |
| `npm run check:no-raw-hex` | PASS (366 files; raw hex only in token declarations) |
| `npm run lint:cycles` | 0 errors, 6 documented orphans |
| `npm run check:i18n` | PASS (86 screens, 0 literals) |
| `npm run guard:secrets` | PASS (2 public env names) |
| `node scripts/qa/qa_runner.js` | SUCCESS, all systems |
| `npm run build` | exit 0 (`dist/` exported) |
| `npm run perf:budget` | PASS (gzip 444,494 / 450,000 B; raw 1,689,778 / 1,750,000 B; 45 route chunks) |

## Not claimed

No push (remote write is owner-gated; earlier session confirmed anonymous
push denied), so no v1.20.4 tag, no CI/Vercel binding, no hosted
seed/quiz-write, no device proof. DB reset / RLS matrix not available on
this host (no docker daemon).
