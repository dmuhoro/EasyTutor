# Profile bootstrap outside the auth callback

## Goal

Keep real-stack sign-up/profile sync out of Supabase's auth-state callback lock,
then verify onboarding and follow-on journeys against the real persisted profile.

## Finding

The auth-state callback awaited `syncProfile`, which calls `auth.getUser`.
It also updated the progress store, whose user setter starts a cloud sync.
CI's captured page state showed the boot deadline expiring while
session/profile sync was still pending. Supabase work must not be started from
inside its auth-state callback; reentrant auth work can wait on the callback's
held lock.

## Acceptance criteria

- The auth-state callback publishes session state synchronously and schedules
  progress/profile sync and login XP after returning from the callback.
- Both real-stack walkthroughs complete onboarding through the UI, verify the
  governed profile write, and wait for Home after reload.
- CI confirms the boot-sync timeout banner does not remain on these flows.
- No database schema/governance or onboarding semantics are changed.
