# Desktop shell (Sprint 125) — verified 2026-12-13 on this Linux host

Spec: `sprints/sprint_125_desktop_shell.md`. Supersedes the earlier
file-only/UNVERIFIED note (that session's shell could not execute commands).

Scope proven here: the Electron shell, the web export it serves, both installer
families (Linux AppImage + deb, Windows NSIS), the packaging gates, and the
Linux/Windows launch paths. **Not** proven here: Google sign-in inside the
packaged app, Supabase-backed persistence, a native-Windows install, and the CI
run — see "Open" at the end.

## Environment

| Item | Observed |
| --- | --- |
| Host | Linux x86_64, 8 cores, 7.3 GB RAM (+7.5 GB swap), display `:0` |
| Node / npm | `v22.22.1` / `11.x` |
| Electron | `38.8.6` (Chrome `140.0.7339.249`) |
| electron-builder | `26.18.0` |
| Windows toolchain | `docker run electronuserland/builder:wine` (`wine-11.0`), `xvfb` inside the container |

Commands below were run from the repo root on branch `feat/desktop-electron-pwa`.

## 1. The packaged app is built from the gate-produced export

```
$ find dist -type f -exec sha256sum {} + | sort -k2 | sha256sum      # before
c67f2d4d7380c21f46166dadcb5efdbe97194a1da00ee6e9b6c481c7f80f14e4  -
$ npm run build                                                      # EXIT 0
$ find dist -type f -exec sha256sum {} + | sort -k2 | sha256sum      # after
c67f2d4d7380c21f46166dadcb5efdbe97194a1da00ee6e9b6c481c7f80f14e4  -
```

The export is byte-identical across a fresh build, so the artifacts below are
packaged from the same `dist/` the gates ran against.

## 2. Packaging defect found, fixed, and gated (this is the important one)

The first `files` pattern was `!**/node_modules/**`. That pattern also matched
`dist/assets/node_modules/**` — every exported webfont and icon font. The
packaged app still booted (fallback fonts), so nothing looked broken; the
runtime probe found 404s and a font-stripped UI.

Fixed by anchoring the exclusion to the app root: `!node_modules/**/*`.

Two fail-closed gates were added and both were observed rejecting the defect:

```
# fixed package
$ node scripts/desktop/verify-packaged-asar.mjs release/linux-unpacked/resources/app.asar
[asar verify] PASS 94/94 exported files present in release/linux-unpacked/resources/app.asar (19 font files)   # EXIT 0

# negative control: the pre-fix Windows asar (same `files` pattern)
$ node scripts/desktop/verify-packaged-asar.mjs release/win-unpacked/resources/app.asar dist
[asar verify] FAIL 37 exported file(s) missing from release/win-unpacked/resources/app.asar
  - dist/assets/node_modules/@expo/vector-icons/.../Ionicons.b4eb097d....ttf
  ...                                                                    # EXIT 1

# negative control: a deliberately font-stripped copy of the fixed package
$ node scripts/desktop/verify-packaged-asar.mjs /tmp/opencode/broken-app/resources/app.asar dist
[asar verify] FAIL 19 exported file(s) missing ...                       # EXIT 1
$ node scripts/desktop/check-packed-app.mjs /tmp/opencode/broken-app
FAIL exported webfonts are served from the package: expected >= 3 .ttf responses with status 200, observed 0 ok / 7 requested
FAIL navigation has no 404 responses: expected 0, observed 7
[desktop check] FAIL                                                     # EXIT 1
```

`desktop:dist:linux` / `desktop:dist:win` run the asar gate automatically after
packaging; the CI Linux job additionally runs the runtime gate.

## 3. Linux artifacts and launch proofs

```
$ npm run desktop:dist:linux
[asar verify] PASS 94/94 exported files present in release/linux-unpacked/resources/app.asar (19 font files)
EXIT:0
-rwxr-xr-x 114M release/EasyTutor-1.22.0.AppImage
-rw-rw-r--  90M release/easytutor_1.22.0_amd64.deb

$ sha256sum release/EasyTutor-1.22.0.AppImage release/easytutor_1.22.0_amd64.deb
c81536f721184135ddccaf662a250666b8210df928a0918cc9024571b18609ee  release/EasyTutor-1.22.0.AppImage
6746506e6669bf4c1fbd3c786ae8c5e13fe3d02b0f53ce38ce4ba6cdd5ebc675  release/easytutor_1.22.0_amd64.deb

$ ls -lh release/linux-unpacked/resources/app.asar
7.0M
$ npx asar list release/linux-unpacked/resources/app.asar | grep -c '^/'   # 138 entries, 0 desktop/icons entries
```

`.deb` metadata and desktop integration:

```
Package: easytutor
Version: 1.22.0
Maintainer: Daniel Muhoro <hellodannymuhoro@gmail.com>
Depends: libgtk-3-0, libnotify4, libnss3, libxss1, libxtst6, xdg-utils, libatspi2.0-0, libuuid1, libsecret-1-0

[Desktop Entry]
Name=EasyTutor
Exec=/opt/EasyTutor/easytutor %U
Icon=easytutor
StartupWMClass=easytutor
Categories=Education;

hicolor/{16,24,32,48,64,128,256,512,1024}x*/apps/easytutor.png   # 9 sizes installed
```

Launch proof — the same runtime gate, run against each launch path
(`desktop:check` = 17 assertions: boot render, 0×404, 0 failed requests,
0 unexpected console errors, 0 page errors, 5/5 webfonts served, SPA entry,
deep-link fallback, missing-asset 404, literal/encoded traversal denied,
malformed encoding denied, client-route boot, post-navigation hygiene):

```
$ node scripts/desktop/check-packed-app.mjs release/linux-unpacked
[desktop check] PASS: packaged app boots and the app:// handler fails closed    # 17 PASS, EXIT 0

$ node scripts/desktop/check-packed-app.mjs release/EasyTutor-1.22.0.AppImage
[desktop check] PASS: packaged app boots and the app:// handler fails closed    # 17 PASS, EXIT 0

$ dpkg-deb -x release/easytutor_1.22.0_amd64.deb /tmp/opencode/deb-x
$ node scripts/desktop/check-packed-app.mjs /tmp/opencode/deb-x/opt/EasyTutor
[desktop check] PASS: packaged app boots and the app:// handler fails closed    # 17 PASS, EXIT 0
```

Denial evidence from the same run (fail-closed, no host file ever returned):

```
PASS encoded traversal: expected 403, no /etc/passwd content, observed 403 leaked=false
PASS malformed percent-encoding (fail closed, no throw): expected 403, observed 403
PASS missing asset: expected 404, observed 404
```

Default launch (no `--no-sandbox`, only `--remote-debugging-port`):

```
$ node /tmp/opencode/appimage-default-launch.mjs release/EasyTutor-1.22.0.AppImage
userAgent: Mozilla/5.0 (X11; Linux x86_64) ... easytutor/1.22.0 Chrome/140.0.7339.249 Electron/38.8.6 ...
pageUrl:   app://easytutor/
DEFAULT LAUNCH PASS
```

Screenshot of the packaged Linux AppImage window (login screen, "Offline Mode
- Data saved locally" banner — offline is expected on this host, see "Open"):

```
$ node /tmp/opencode/appimage-screenshot.mjs release/EasyTutor-1.22.0.AppImage \
    docs/evidence/2026-12-13-desktop-linux-appimage-login.png
{ "url": "app://easytutor/login", "title": "EasyTutor", ... }      # EXIT 0
```

`docs/evidence/2026-12-13-desktop-linux-appimage-login.png` (69 KB, 1280×800).
The Windows capture is `docs/evidence/2026-12-13-desktop-windows-wine-login.png`.

## 4. Windows NSIS artifact + wine launch proof

The bare-host cross-build still fails (no wine, no passwordless sudo):

```
$ npx electron-builder --win nsis --publish never
  • building target=nsis ...
  ⨯ wine process failed ENOENT
```

The same builder inside the wine image succeeds:

```
$ docker run ... electronuserland/builder:wine -lc 'npm run desktop:dist:win'
[asar verify] PASS 94/94 exported files present in release/win-unpacked/resources/app.asar (19 font files)
EXIT:0
-rw-r--r-- 100M release/EasyTutor Setup 1.22.0.exe

$ file "release/EasyTutor Setup 1.22.0.exe"
PE32 executable for MS Windows 4.00 (GUI), Intel i386, Nullsoft Installer self-extracting archive, 5 sections
$ sha256sum "release/EasyTutor Setup 1.22.0.exe"
23f370964e803490f487600799d0e62121c88074e7fe978909e2095b9423a7b0
$ 7za l "release/EasyTutor Setup 1.22.0.exe"        # NSIS-3 Unicode, non-one-click
  ... $PLUGINSDIR/app-64.7z  103257649 (payload) ... $R0/Uninstall EasyTutor.exe
```

Launch proof under wine + Xvfb (attach to the running exe, then drive the
renderer over CDP):

```
$ docker run ... -lc 'xvfb-run -a wine release/win-unpacked/EasyTutor.exe --no-sandbox --disable-gpu --remote-debugging-port=9256 & sleep 12; node win-cdp-check.mjs 9256 win-smoke.png'
url: app://easytutor/login
textContent: "... EasyTutor ... Sign In ... Continue with Google ..."
offline: true
fonts: { requested: 5, ok: 5 }
notFound: []
pageErrors: []
unexpectedErrors: []
WIN SMOKE PASS: packaged Windows renderer boots /login, serves webfonts, no 404s     # EXIT 0
```

Screenshot: `docs/evidence/2026-12-13-desktop-windows-wine-login.png` (72 KB).

What this does **not** prove: the NSIS installer UI, Start-menu/registry
integration, or behaviour on real Windows. It proves the packaged Windows
payload boots and renders from `app://easytutor`, with the fonts the asar gate
now guarantees.

## 5. Repo gates on the final tree

```
$ npm run typecheck                      # EXIT 0, tsc --noEmit
$ npm run lint                           # EXIT 0, 0 errors / 152 pre-existing warnings
$ npm test                               # EXIT 0, 175 files / 945 tests, 164s
$ npm run build                          # EXIT 0, export + PWA injection
$ node scripts/architecture/validate_boundaries.js
[AUDIT PASSED] No architecture violations found.                          # EXIT 0
$ node scripts/qa/qa_runner.js
[QA] SUCCESS: Flow Tests
[QA] All systems verified. Ready for release.                             # EXIT 0
$ node scripts/pwa/audit-installability.mjs
[PWA audit] PASS ... (8 checks) Installability asset checks passed.       # EXIT 0
$ npm run test:e2e:desktop
2 passed (19.0s)                                                          # EXIT 0
```

## 6. Boundaries read, cited, unchanged

- `lib/authRedirect.ts:13-21` — origin allow-list (W3 hook point).
- `screens/auth/login.tsx:70,118,152` — Google sign-in + redirect construction.
- `lib/supabase.ts:37,202-206,228-233` — URL validation requires `https:`; session
  storage is AsyncStorage.
- `lib/haptics.ts:8-9`, `lib/stt.ts:6-9`, `lib/tts.ts:15-28` — existing web shims.
- `lib/ai/endpointPolicy.ts:42-47`, `lib/documentExtractionPdf.ts:19-21`.

No auth, session, Supabase, or upload code was changed by this chunk.

## Open (honest, not "done")

1. **Google sign-in inside the packaged app (W3)** — deferred pending the joint
   review and an owner-side Supabase redirect registration; the packaged origin
   is `app://easytutor`, which is not an HTTP redirect origin. No auth code was
   written or guessed.
2. **Supabase-backed persistence (`quiz_sessions` / `user_progress`)** — no
   repo secret `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   exists yet (`gh secret list` is empty), so every installer built here inlines
   the local `http://127.0.0.1:54321` value, `lib/supabase.ts:37` rejects it (not
   https), and the app runs in its declared offline mode. The workflow exports
   those secrets when present and emits an explicit `::warning::` when they are
   missing instead of shipping a silently degraded build.
3. **Native Windows install** — not performed. The `.exe` was built and its
   payload launch-proven under wine; installer UI/OS integration is untested.
4. **CI** — the two-OS workflow (with the asar gate, the Supabase config export,
   and the Linux `xvfb` launch proof) is committed and YAML-validated, but has
   not been dispatched; no CI result is claimed here.
5. **Desktop acceptance flows (W4)** — quiz-to-completion, German flow, document
   upload, and persisted progress inside the packaged app are blocked by (1) and
   (2). The web-level equivalents are covered by the existing suite.

## Secret hygiene

No secret value appears in this document, in logs, or in the diff. Only the
env **names** `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` are
referenced. `.env*` files are never printed; `release/` is git-ignored.

## Phase 0 baseline run (20261213-105232 UTC, host: Xecuterr, user: daniel-muhoro)

- Branch: feat/desktop-electron-pwa @ 0fb23810a59f2db8feaaba19086a43c9c65534cb
- npm install exit: 0
- Gate results:
  - PASS  npm install (exit 0)
  - PASS  npm run typecheck (exit 0)
  - PASS  npm run lint (exit 0)
  - PASS  npm test (exit 0)
  - PASS  npm run build (exit 0)
  - PASS  pwa audit-installability (exit 0)
  - PASS  validate_boundaries (exit 0)
  - PASS  qa_runner (exit 0)
- Full log: docs/evidence/phase0-baseline-20261213-105232.log
- Failure classification (regression / environment / timeout / flake): TODO — triage each FAIL above; do not weaken tests.
