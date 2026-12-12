# Auth callback profile bootstrap verification

Date: 2026-12-12  
Source commit: `72956d7f5ff968b68dda0e165b2326affaacbe94`  
Specification commit: `7cb7321`

## Finding and change

CI page state showed the boot-sync deadline expiring while profile sync was
pending. The auth-state callback awaited `syncProfile` (which calls
`auth.getUser`), and setting the progress-store user ID also starts cloud
sync. The callback now publishes the session synchronously and defers
progress/profile sync and login XP until after it returns. Deferred work is
guarded against a stale session and an unmounted layout.

No database schema/governance or onboarding semantics changed.

## Local verification

- `npm run typecheck`: passed.
- `npm run lint`: passed, 0 errors / 152 existing warnings.
- `npm test`: passed, 175 files / 945 tests.
- `node scripts/architecture/validate_boundaries.js`: passed.
- `node scripts/qa/qa_runner.js`: passed all systems.
- `npm run build`: passed, including the web export and PWA assets.

## Remote verification

[CI run 48942304008](https://github.com/dmuhoro/EasyTutor/actions/runs/48942304008)
passed on the source commit. The build job, 251-assertion RLS matrix, all
13/13 real-stack e2e tests, and authenticated WCAG audit passed. The e2e
walkthroughs included automotive persistence, real-UI onboarding, SWE drill
answer persistence, and the boot-sync banner recovery control.

At this evidence point the `v1.21.1` tag exists, but no GitHub release has
been published. The tag-triggered Android APK workflow remains pending; the
earlier debug QA APK was built from `ff53a42` and is not the artifact for this
source commit. No Play Store signing or submission is claimed.

## Android candidate workflow update

The first tag-triggered Android run (`48943103394`) failed during SDK setup
because the workflow requested the removed SDK package `tools`. The workflow
was corrected to request `platform-tools` in commit `5e96d7d`, and CI run
`48943819579` passed. Corrected build run
[`48943836783`](https://github.com/dmuhoro/EasyTutor/actions/runs/48943836783)
passed SDK setup, dependency installation, build-info generation, and Expo
prebuild. Its Gradle `assembleRelease` step remains in progress at the latest
check; GitHub log retrieval timed out. The APK artifact and GitHub release
have not been verified.
