# Real-stack e2e profile bootstrap synchronization

## Goal

Make the automotive and SWE real-stack browser walkthroughs deterministic when
they set `profiles.onboarding_complete` through the test harness.

## Finding

The test waited until the default profile row existed, but row visibility does
not prove that the app's asynchronous profile bootstrap has finished. The app
can still complete its initial sync after the test's service-role update and
leave the in-memory onboarding state false.

## Acceptance criteria

- The automotive fixture waits for the app's successful profile-sync signal
  before its service-role profile update.
- The SWE walkthrough completes onboarding through the real UI and verifies
  the persisted profile and post-reload route.
- No production onboarding or database-governance behavior is changed.
