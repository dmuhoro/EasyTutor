# Sprint 99 — Android preview APK and web download

**Spec:** `sprints/sprint_99_unlock_layers.md` · **Date:** 2026-11-29
**Build profile:** `preview` (internal distribution, signed with the project's
EAS keystore).

## Why the first successful build was not published

- EAS build `7d7d59eb-6c11-4e8f-aab4-c14ea2f1b528` finished successfully.
- Artefact: `application/octet-stream`, 111,882,975 bytes (~107 MB), public
  `expo.dev` permalink returning HTTP 200 with `Content-Disposition: attachment`.
- However the EAS log reported **no environment variables** for the `preview`
  environment. `lib/supabase.ts:23-24` reads `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_ANON_KEY`; with both absent it fails closed at
  `lib/supabase.ts:199-203`. That APK would not function end-to-end, so it was
  **not** presented as the finished product.
- The old `.easignore` re-included `.env.local`, which holds a `STITCH_API_KEY`
  alongside the two public values. Re-including it would put a secret inside a
  publicly downloadable APK. That line was removed and the values were instead
  set on the EAS project's `preview` environment.

## Configuration fix

Only two names were set, both `plaintext` and project-scoped on `preview`:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

No value was printed, committed, or written into the repository. Lookup was
verified by name count only. `.env.local` remains excluded from the EAS archive.

## Published build

- **Build id:** `093a6494-fdf6-4b80-ae42-c32ca1433460`
- **Build page:** https://expo.dev/accounts/dmuhoro/projects/easytutor/builds/093a6494-fdf6-4b80-ae42-c32ca1433460
- **Direct APK download:** https://expo.dev/artifacts/eas/NmZOBGaACgtnn4jjBAR9U4Pvu96em_Ko83kQ-ASm6To.apk
- **EAS log proof:** `Environment variables with visibility "Plain text" and
  "Sensitive" loaded from the "preview" environment on EAS:
  EXPO_PUBLIC_SUPABASE_ANON_KEY, EXPO_PUBLIC_SUPABASE_URL.`
- **Artefact check:** HTTP 200, `application/octet-stream`, 111,883,295 bytes.
- **SHA-256:** `6407d9a7863329fc5815faeadffa9c7a8c78dfb14313690049b3ea078f1ae624`
- **Bundle check (counts only, no value printed):** `EXPO_PUBLIC_SUPABASE_URL`
  present in `assets/index.android.bundle`, anon key present,
  `STITCH_API_KEY` absent.

The link is published from `README.md`, so it is reachable from the repository
and the web without repository credentials.

## Not claimed

- No device is attached (`adb devices` empty), so `D06`/`GT-23`/`C34` are not
  proven. A build is not a device walk.
- This is a preview build, not a Play Store release and not the `v1.17.0` tag.
- No readiness row was promoted by an APK build.
- The app's remote flows still depend on the hosted backend and a signed-in
  learner; the live AI rail (`D05`) is unproven.
