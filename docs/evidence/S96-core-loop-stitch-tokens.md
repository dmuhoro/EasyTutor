# Sprint 96 — core-loop quiz accent aligned to Stitch tokens (red/green)

**Date:** 2026-11-28 · **Base:** `main` `dac451d` · **Spec:**
`sprints/sprint_96_core_loop_stitch_tokens.md`

## Real path under test

`components/QuizEngine.tsx` is rendered by the shipped quiz routes (high-school,
university, self-directed, practice-session and AI-literacy). Its dark surface
used the off-palette blue `#4f7cff` for the progress fill, subject chip, loading
indicator, retry and next-question buttons, selection state and JS icons. The
downloaded Stitch dark-quiz reference uses `#4edea3`, already declared as
`brand-300` in `tailwind.config.js` and `COLORS.brand[300]` in
`src/design/tokens.ts`. The test mounts the real component with one custom
question and reads the rendered tree; it is not a standalone colour helper.

## Red — before the fix

`npx vitest run tests/design/quiz-stitch-accent.test.tsx`

```
 FAIL  ... > renders the Stitch teal accent and no off-palette blue on the real quiz surface
AssertionError: expected '{"type":"View","props":{"className":"…' to contain 'bg-brand-300'

 Test Files  1 failed (1)
      Tests  1 failed (1)
```

After the accent substitution, a second red exposed the contrast consequence of
moving from a mid-blue to a bright teal fill:

```
 FAIL  ... > keeps teal-fill labels and white-card icons WCAG-safe after answering
AssertionError: expected '{"type":"View","props":{"className":"…' to contain 'text-brand-900'

 Test Files  1 failed (1)
      Tests  1 failed | 1 passed (2)
```

## Change

- Off-palette blue in the quiz engine is replaced by the exact Stitch token:
  `bg-/text-/border-/shadow-brand-300` and `COLORS.brand[300]` for JS icons on
  the dark surface.
- Teal-fill labels use `text-brand-900` (`#101414`) with `COLORS.brand[900]`
  icons. White on `#4edea3` is about 1.7:1; ink on it is about 10:1.
- Icons inside the white `Card` use `COLORS.brand[500]` (`#00614f`) rather than
  the bright dark-surface accent.
- No layout, copy, cap, budget, threshold or backend path changed.

## Green — after the fix

```
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

The first test asserts teal classes and fails closed on any surviving
`legacy-blue-ribbon` or `#4f7cff` in the rendered tree. The second drives an
answer press and asserts no white label sits on a teal fill and that the
explanation icon uses the deep teal token.

## Full local gate

Typecheck 0 errors, lint 0 errors (129 existing warnings), `npm test` **120 files
/ 639 tests**, architecture boundaries 0 violations, raw-hex gate PASS (319
shipped source files), QA all systems verified, readiness unchanged at PILOT
77.1% / `openP0=5` / `criticalNotCI=6` / `READY=NO`, web export OK, perf budget
PASS (gzip 448,788 B against 450,000 B; unchanged), `e2e:full` 5/5 against the
real local Supabase stack.

## CI proof

- PR head `051cc22`: CI `46179825843` fully green on `build`, `RLS matrix` and
  `Real stack`.
- Merge on `main` `af53868`: CI `46180196822` fully green on the same three jobs.
- The docs-only proof PR's first two CI attempts (`46180923669` on head
  `644d886`, and `46181819898` on head `489741b`) failed only in `Real stack`
  with `address already in use` on ports 54322/54324/54325. None of those PRs
  changed runtime code. The cause was a local Supabase stack left running on the
  same host as the runner, not the change. After `supabase stop`, the failed job
  was re-run without any file change and CI `46181819898` completed fully green
  on `build`, `RLS matrix` and `Real stack`.

## Governance

- No readiness row promoted; no gate file fabricated.
- No matcher, timeout, threshold, cap or budget changed.
- No secret, token, credential or learner datum in the change.
- README, STATUS and CHANGELOG move with the behaviour.
- CI proof is recorded separately after a green PR head and green `main`.
