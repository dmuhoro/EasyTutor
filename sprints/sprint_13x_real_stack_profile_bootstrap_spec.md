# Real-stack e2e profile bootstrap synchronization

## Goal

Make the automotive and SWE real-stack browser walkthroughs complete onboarding
through the real UI and wait for the persisted profile before continuing.

## Finding

The profile fixture shortcut could race asynchronous profile sync. CI also
showed that checking only the URL after reload can pass before the home screen
has finished booting, leaving later navigation on the startup progress state.

## Acceptance criteria

- Both walkthroughs complete the seven-step wizard via the shared browser
  helper, verify the governed profile write, and wait for Home after reload.
- No production onboarding or database-governance behavior is changed.
