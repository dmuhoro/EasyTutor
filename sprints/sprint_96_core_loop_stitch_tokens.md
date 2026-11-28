# Sprint 96 — core-loop quiz accent aligned to Stitch tokens

**Date:** 2026-11-28 · **Base:** `main` `dac451d` · **Type:** design-system
alignment on the real quiz path.

## Trigger and premise check

The downloaded Stitch folders were audited in Sprint 92: all 35 screen exports
are byte-identical or whitespace-only against `docs/design/stitch/`, and the two
new theme specs (`Warm Editorial Scholar`, `Ink Scholar Dark`) describe tokens
already declared in `src/design/tokens.ts` and mirrored in `tailwind.config.js`.
There is no new visual direction in that download to copy, and no downloaded
HTML is imported anywhere in the app.

The real gap is drift in shipped screens. `components/QuizEngine.tsx` — rendered
by the live high-school, university, self-directed, practice-session and
AI-literacy quiz routes — used the off-palette blue `legacy-blue-ribbon`
(`#4f7cff`) for its progress fill, subject chip, selection state, icons and
primary buttons. The downloaded dark-quiz reference
(`easytutor_practice_quiz_question_3_dark_mode/code.html`) uses `#4edea3`, which
is already `brand-300` in the Tailwind mirror and `COLORS.brand[300]` in the
token module.

## Real boundary

`components/QuizEngine.tsx`: class names at the progress header, subject chip,
loading indicator, error retry, selected option, explanation and next-question
button, plus the matching JS icon colours. Live consumers are
`screens/high_school/[subject]/quiz.tsx:80`,
`screens/university/[course]/quiz.tsx:31`, `screens/self_directed/quiz.tsx:31`,
`screens/shared/practice-session.tsx:226` and
`screens/ai_literacy/index.tsx:318+`. This layer changes only the accent; no
layout, copy, cap, budget, threshold or backend path is touched.

## Spec

1. Replace the off-palette blue accent on the dark quiz surface with the exact
   Stitch token `#4edea3` (`bg-/text-/border-/shadow-brand-300`, and
   `COLORS.brand[300]` for JS icons on that surface).
2. Keep contrast safe where the same accent sits on a different surface:
   - teal fills carry `text-brand-900` (`#101414`) and
     `COLORS.brand[900]` icons, because white on `#4edea3` is about 1.7:1;
   - icons inside the white `Card` use `COLORS.brand[500]` (`#00614f`), not the
     bright dark-surface accent.
3. Add a real-route test that mounts the live `QuizEngine` with one deterministic
   custom question, asserts the teal classes and the absence of the blue
   literal, then drives an answer and asserts the contrast-safe label/icon
   tokens. It must be **red before** the change.
4. Full local gate green. README/STATUS/CHANGELOG move with the behaviour; CI
   proof is recorded in a separate docs change after green head and green
   `main`. No row promoted, no matcher or budget weakened.

## Acceptance

- No `legacy-blue-ribbon` or `#4f7cff` survives in the rendered quiz tree.
- Teal-fill labels and white-card icons pass the token contrast rules.
- Bundle budget unchanged; locale parity and raw-hex gate stay green.
- No readiness row promoted by this code unit.
