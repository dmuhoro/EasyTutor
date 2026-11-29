# Sprint 101 — final Android preview APK (after app code landed)

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_101_pilot_to_90.md`
**Source tree:** `main` `71b388fdf84b5d28e416fcc6f65ac08f703ea507` (clean; CI `46294311104` success)
**Build profile:** `preview` (internal distribution, signed with the project EAS keystore)

## Why this build replaces the Sprint 100 APK

The published Sprint 100 artefact `cf7a5ffe…` was built from `98d6bac`, before
C13 Socratic wiring (PR #102), the C37/mobile-Lighthouse gates (PR #103), the
capacity model (PR #104), the v1.17.0 German-track integration (PR #105) and the
1.18.0 source version (PR #107). This build was started only after those merges
and a green `main` run, so it is the first preview containing that app code.

## Build and artefact

- **Build id:** `2bc96cd4-60fb-4f7b-ab50-7881785d29af`
- **Build page:** https://expo.dev/accounts/dmuhoro/projects/easytutor/builds/2bc96cd4-60fb-4f7b-ab50-7881785d29af
- **Direct APK download:** https://expo.dev/artifacts/eas/pfetjd88ev51rvkroZBBvzlM5nhprZxHkI61DXn2_Hs.apk
- **EAS result:** `FINISHED`, Android, `preview`, `EAS_EXIT=0`; message
  `Sprint 101: v1.18.0 preview after v1.17.0 integration and C13`.
- **Recorded source SHA:** `gitCommitHash` `71b388fdf84b5d28e416fcc6f65ac08f703ea507`.
- **EAS `appVersion`:** `1.0.0` (the project uses `appVersionSource: remote`;
  the same value was reported for build `cf7a5ffe…`). The **source** version in
  `package.json`, `package-lock.json` and `app.json` is `1.18.0`. No claim is
  made that the APK's reported app version is 1.18.0.
- **HTTP check:** final response 200, `application/octet-stream`,
  `Content-Disposition: attachment`, 111,927,323 bytes.
- **SHA-256:** `33092ed6ddd8d345c021040d90fde8d5395458171a60f0754d0c303ab4990235`

The EAS log reported only the **names** of the two `preview` environment
variables (`EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SUPABASE_URL`); no value
was printed. A local, name-only lookup in `assets/index.android.bundle`
counted URL 1, anon key 1, `STITCH_API_KEY` 0. Only counts are recorded here.

## Not claimed

- No device is attached (`adb devices` was empty); `D06` / `GT-23` / `C34` are
  not proven. A build is not a device walk.
- This is a signed preview, not a Play Store release, not the `v1.17.0` tag and
  not a new tag or GitHub release. No tag or release command was given.
- No readiness row was promoted by the build; the staging smoke workflow still
  has no secrets set, and no hosted sign-in or live AI call was performed here.
- No visual or pixel parity with the Stitch screenshots is claimed. The coverage
  ledger still records 17 `WIRED-LIVE` and 18 `WIRED-PARTIAL`.
