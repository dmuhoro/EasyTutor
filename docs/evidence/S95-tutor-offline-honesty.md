# Sprint 95 — honest offline state in the tutor session (red/green)

**Date:** 2026-11-28 · **Base:** `main` `e01a7f7` · **Spec:**
`sprints/sprint_95_tutor_offline_honesty.md`

## Real path under test

The real `/tutor/session` route showed `t('offlineMessages')` whenever NetInfo
reported no connection. That shared key says "Messages will send when you
reconnect." It is accurate in `screens/tabs/study.tsx`, which owns the persisted
offline queue, but false in the tutor session: its input and send control are
disabled offline and it neither enqueues nor replays anything. The test mounts
the real route with NetInfo offline and reads the rendered tree.

## Red — before the fix

`npx vitest run tests/screens/phase2-tutor-session.test.tsx`

```
 FAIL  ... > tells the truth when offline: no queued-delivery claim and sending disabled
AssertionError: expected '{"type":"SafeAreaView","props":{"clas…' to contain
'I'm having trouble connecting. Pleas…'

 Test Files  1 failed (1)
      Tests  1 failed | 4 passed (5)
```

## Change

`screens/tutor/session.tsx` now reuses the already-shipped
`t('troubleConnecting')` string ("I'm having trouble connecting. Please try
again."). It makes no queue promise and invents no draft id or reset time. No new
locale key was added: CI's web entry was 449,986 B of gzip against a 450,000 B
budget, and adding three strings pushed it to 450,026 B. Rather than raise the
budget or weaken the gate, this layer reuses an existing honest string and adds
no bundle weight. The study tab keeps its accurate queue banner and its
behaviour byte-identical.

## Green — after the fix

```
 Test Files  1 passed (1)
      Tests  5 passed (5)
```

The test also asserts the false queue sentence is absent and the send control is
disabled. Existing cited-answer, back, daily-limit and not-in-notes tests are
unchanged and green.

## Full local gate

Typecheck 0 errors, lint 0 errors, `npm test` 119 files / 637 tests, boundaries
0 violations, QA verified, readiness unchanged, web export OK, `e2e:full` 5/5
against the real local Supabase stack.

## CI proof

- The first PR head with three new locale strings failed only the `build` job's
  `Web entry size budget` step: gzip 450,026 B against 450,000 B. The threshold
  was **not** raised. The new strings were removed and the existing honest key
  reused instead.
- Final PR head `5b8c605`: CI `46171875879` fully green; web entry gzip
  449,985 B (15 B under budget).
- Merge on `main` `4bc7916`: CI `46172287545` fully green on the same three jobs.

## Governance

- No readiness row promoted; no gate file fabricated.
- No matcher, timeout, threshold, cap or budget changed.
- No secret, token, credential or learner datum in the change.
- README, STATUS and CHANGELOG move with the behaviour.
