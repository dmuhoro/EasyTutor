# Sprint 100 — final Android preview APK (after UI landed)

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_100_stitch_ui_and_staging_smoke.md`
**Source tree:** `main` `98d6bac01dc550dd9f0720b8ffa4d146fb4a8c43`
**Build profile:** `preview` (internal distribution, signed with the project EAS keystore).

## Why this build replaced the Sprint 99 APK

Build `093a6494` was published when the Stitch check-email screen had not landed,
so it was explicitly marked superseded. The UI landed on `main` in PR #99
(`a496fdc`) and the honest coverage ledger landed in PR #100 (`98d6bac`). This
build was started **after** that merge, from the merged `main` tree. The later
README/evidence PR changes only documentation; it does not alter the app bundle.

## Green proof before building

- PR #99 head `78a0b67`: CI run `46267087977` — success.
- PR #100 head `b8110ce7`: CI run `46268420560` — success.
- `main` `98d6bac`: CI run `46268874832`. The first attempt failed in the
  real-stack job because the GitHub runner had port `54322` already bound
  (`failed to bind host port 0.0.0.0:54322/tcp`) and a registry data-limit error
  during image pull — no test assertion failed. `gh run rerun --failed` on the
  same SHA completed successfully. No gate, threshold or assertion was weakened.

## Build and artefact

- **Build id:** `cf7a5ffe-9c6b-4705-bf32-3250f57750e1`
- **Build page:** https://expo.dev/accounts/dmuhoro/projects/easytutor/builds/cf7a5ffe-9c6b-4705-bf32-3250f57750e1
- **Direct APK download:** https://expo.dev/artifacts/eas/8HCBppmCpsy-Ffou890VtCbtDcrvYKPoOQM41bjSVaY.apk
- **EAS result:** `FINISHED`, Android, `EAS_EXIT=0`; message `Sprint 100 UI: check-email screen and lazy login`.
- **HTTP check:** 200, `application/octet-stream`, `Content-Disposition: attachment`, 111,885,479 bytes.
- **SHA-256:** `d2937302a21d7eceeafb1857cb8f4b06d7ecb3d9d371d4cbe18f9534f5403f1d`

The EAS log reported the two config **names** loaded from the `preview`
environment (`EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SUPABASE_URL`); no
value was printed. A local, name-only lookup counted the configured values in
`assets/index.android.bundle`: URL count 1, anon-key count 1, `STITCH_API_KEY`
value count 0. Only counts are recorded here.

## Not claimed

- No device is attached (`adb devices` empty); `D06` / `GT-23` / `C34` are not
  proven. A build is not a device walk.
- This is a signed preview, not a Play Store release and not the `v1.17.0` tag.
  No release was created and no tag was pushed: the owner's exact
  `PUBLISH APK PREVIEW <tag-name>` and `TAG v1.17.0` commands have not been given.
- No readiness row was promoted by the build; the staging smoke workflow still
  has no secrets set, and no hosted sign-in or live AI call was performed here.
- No visual or pixel parity with the Stitch screenshots is claimed. The coverage
  ledger (`docs/design/stitch/coverage.json`) records honest implementation
  status: 17 `WIRED-LIVE`, 18 `WIRED-PARTIAL`.
