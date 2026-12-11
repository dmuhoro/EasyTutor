# Sprint 124 — Android release build path

## Status

Approved for implementation and verification as part of the requested
`v1.21.1` release. The latest published GitHub release is `v1.21.0`; its
source package/app version is `1.20.3` and its CI run is red. Do not describe
that release as CI-green.

## Scope

- Add a GitHub Actions workflow that builds an Android APK on a version tag
  and supports a manual ref.
- Add local build and install helpers for the same APK output.
- Align package, Expo, Android version name, and Android version code for the
  next candidate (`1.21.1`, code `12101`).
- Keep the web-only PDF.js parser out of the native Hermes bundle while
  retaining typed, fail-closed native PDF handling and web PDF extraction.
- Publish the APK as a QA/sideload artifact only. The repository's default
  debug signing configuration is not a Play Store signing identity.
- Publish the GitHub release only after the release gates and tag build pass;
  record exact commit, CI, APK, and release evidence.

## Out of scope

- Play Store submission or production signing-key setup.
- Database, curriculum, or application behavior changes beyond the separately
  specified active sprints.
- Claiming production deployment or device verification without direct proof.

## Acceptance

- A clean release APK can be built from the tagged candidate with the
  documented workflow.
- `npm run typecheck`, `npm run lint`, `npm test`, architecture/AI/design
  boundaries, QA runner, web export, and the entry budget pass on the release
  candidate.
- README, STATUS, and CHANGELOG distinguish the published `v1.21.0` from the
  `v1.21.1` candidate until GitHub release and CI proof exist.
- The final notes identify the Android APK as debug-signed QA/sideload output,
  not a Play Store release.
