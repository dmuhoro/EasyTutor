# Sprint 125 — Desktop shell (PWA + Electron installer) SPEC

Status: W1/W2 verified by command output on this machine — both installer
families (Linux AppImage+deb, Windows NSIS) build, pass the packaging gates, and
launch-prove their payload (Windows under wine + Xvfb). W3 auth remains open and
is explicitly deferred to joint review with Opencode; a native-Windows install
and the CI run are also still open (see W5 + "Open"). No behavior of the app
itself changes.

## Goal

Ship desktop-usable EasyTutor without forking the app: a PWA-quality web
desktop experience plus an Electron installer that wraps the existing web
export (`dist/`) for Linux (.AppImage/.deb) and Windows (.exe/NSIS, UNSIGNED
QA builds). No Tauri, no UI fork, no backend rewrite.

## Boundaries (read before editing; cite file:line in notes)

- Auth redirect: `lib/authRedirect.ts:13-21` — `buildAuthRedirect` uses
  `window.location.origin` on web (`Platform.OS === 'web'`) and
  `Linking.createURL` on native. Google OAuth passes through it at
  `screens/auth/login.tsx:115-121` (redirectTo), sign-up at `:66-72`
  (emailRedirectTo), password reset at `:151-154`.
- Auth storage: `lib/supabase.ts:228-233` — Supabase client persists the
  session in `AsyncStorage` (`persistSession: true, autoRefreshToken: true`).
  No source file imports `expo-secure-store` (only listed as an Expo plugin
  in `app.json:39`); the web/desktop path never touches a native secure
  store, so there is no native-storage crash to guard on desktop.
- Platform branching that already covers desktop (Electron reports
  `Platform.OS === 'web'` because it loads the web export):
  `lib/haptics.ts:8-9` (no-op on web), `lib/stt.ts:6-9` (fail-closed
  `null`), `lib/tts.ts:15-28` (expo-speech with `onUnavailable` fallback),
  `lib/ai/endpointPolicy.ts:42-47` (loopback model URLs refused on web),
  `lib/documentExtractionPdf.ts:19-21` (pdf.js worker on web).
- Governance: desktop shell files must never import `governedQueries` /
  `governedWrites` / `taxonomyGuards` and never touch Supabase directly
  (Constitution Article III, ADR-006). The Electron shell loads the built
  web app; it is a window manager, not a data path.

## W1 — PWA / desktop UX polish (this machine)

- Verify installability assets exist and agree: `public/manifest.json`
  (name/short_name, `start_url`/`scope` `/`, `display: standalone`, 192 + 512
  PNG icons, narrow + wide screenshots) is copied to `dist/` and linked from
  `dist/index.html` by `scripts/pwa-assets.mjs:13-47`; `public/service-worker.js`
  (cache name `easytutor-v2`, navigation network-first + static cache-first)
  ships in the export. Audit with `npm run build` then
  `node scripts/pwa/audit-installability.mjs`.
- Desktop layout at 1280+: the web shell uses a centred content column + 80 px
  rail at wide viewports (`README.md:303-305`); login targets are proven at
  44×44 CSS px with zero axe violations (`tests/e2e/desktop-interactions.spec.ts`,
  `playwright.config.js:24-28` desktop-1280 project). Fix only real
  breakages; keep mobile intact.
- Confirm `npm run build` (`expo export --platform web`) and `npm run web`.

## W2 — Electron shell + packaging (this machine)

- Add dev deps `electron` + `electron-builder` (then `npm install` on a
  networked host to re-sync `package-lock.json` — `npm ci` fails on a
  stale lockfile).
- New `desktop/main.js` + `desktop/preload.js`:
  - `BrowserWindow` with `contextIsolation: true`, `nodeIntegration: false`,
    `sandbox: true`; no raw Node exposed to the renderer; preload exposes
    only a minimal version/platform bridge via `contextBridge`.
  - Serve the web export through a privileged internal scheme when packaged
    (`app://easytutor/`, registered with `standard`/`secure` privileges) and
    load `app://easytutor/`. Loading `file://dist/index.html` is not viable:
    the Expo single-output export uses absolute asset URLs (`/_expo/...`,
    `/favicon.ico`), which resolve to the filesystem root under `file://` and
    render a blank window. The scheme handler resolves only paths inside
    `dist/` (traversal denied) and falls back to `index.html` for extensionless
    SPA routes. In dev, load the dev server URL (`ELECTRON_START_URL`,
    default `http://localhost:8081`).
  - Fail closed on navigation: `setWindowOpenHandler` denies new windows and
    opens `https:` URLs in the system browser via `shell.openExternal`;
    `will-navigate` **and `will-redirect`** allow only the app origin
    (dev-server origin, or `app://easytutor` when packaged) and deny
    everything else. Malformed percent-encoding in a request path is denied
    (403) instead of throwing inside the protocol handler. No OAuth redirect
    handling here — that is W3.
- `package.json` scripts: `desktop:dev`, `desktop:start`, `desktop:pack`,
  `desktop:verify`, `desktop:check`, `desktop:dist:linux`,
  `desktop:dist:win`, `desktop:dist`. Builder config (`build` key): `appId
  com.danielmuhoro.easytutor`, `productName EasyTutor`, app icon
  (`build/icons/` 16–1024 px generated from `assets/icon.png`, replaces the
  default Electron icon), top-level `desktopName: easytutor.desktop` with
  `linux.syncDesktopName: true` so the installed `.desktop` filename matches
  Electron's app_id/WM_CLASS, Linux (AppImage, deb), Windows (nsis), `asar:
  true`, directories `app: .`, `output: release/`, `files` = `dist/**`,
  `desktop/**`, `package.json`, `!node_modules/**` (root `node_modules` only —
  see the packaging defect below). UNSIGNED QA builds (no cert).
- Packaging defect found by the runtime probe and fixed (2026-12-13): the
  first `files` pattern was `!**/node_modules/**`, which also matched
  `dist/assets/node_modules/**` — every exported webfont and icon font. The
  installers shipped without their `.ttf` files and still "worked" with
  fallback fonts, so nothing looked broken. Fixed by anchoring the exclusion
  to the app root (`!node_modules/**/*`), and two gates now fail closed on a
  repeat: `desktop:verify` (`scripts/desktop/verify-packaged-asar.mjs`)
  compares the asar listing to `dist/` file-by-file, and `desktop:check`
  (`scripts/desktop/check-packed-app.mjs`) launches the package and requires
  ≥3 `.ttf` responses with status 200. Both were observed rejecting a
  deliberately font-stripped package (19 files missing, `0 ok / 7 requested`).
- Prove: packaged app launches and renders home/login (owner/Opencode
  machine with a display or headless smoke; record command + result).
- Verified on Linux 2026-12-13: `.AppImage` (114 MB) and `.deb` (90 MB) built
  from a gate-produced `dist/`, asar 7.0 MB with 138 entries (94/94 exported
  files, 19 fonts); unpacked, AppImage, and extracted `.deb` payload each
  launch and pass all 16 `desktop:check` assertions (boot, fonts, SPA entry,
  deep-link fallback, 404, literal/encoded traversal, malformed encoding,
  client-route boot, zero unexpected console errors); the AppImage also
  launches without `--no-sandbox`. Commands and output:
  `docs/evidence/2026-12-12-desktop-shell.md`.
- Windows NSIS **is built and launch-proven on this machine (2026-12-13)** via
  the `electronuserland/builder:wine` container: `desktop:dist:win` produced
  `EasyTutor Setup 1.22.0.exe` (100 MB, NSIS-3 Unicode, `app-64.7z` 98 MB,
  asar-verify PASS) and the extracted `win-unpacked/EasyTutor.exe` boots
  `app://easytutor/login` under wine + Xvfb with the full login UI and zero
  console errors. The **bare-host** cross-build still fails with
  `wine process failed ENOENT` (no wine, no passwordless sudo); CI packages
  Windows on `windows-latest` natively. The `.exe` is not a substitute for a
  native-Windows run: it is unsigned, and the wine proof covers render, not
  installer UI or shell integration.


## W3 — Auth/session hardening (DEFERRED, joint with Opencode)

Do not wire before the joint review. Known facts for that review:

- In the packaged app the renderer is the web export served from
  `app://easytutor`, so `buildAuthRedirect('/')` returns
  `app://easytutor/`. That is not an `http(s)` origin an external browser can
  be redirected to, and Supabase only redirects to allow-listed `redirectTo`
  URLs. Google OAuth and the email-confirmation / password-reset links
  therefore fail unless the project allow-list and the redirect construction
  change together.
- Candidate Electron-safe patterns (to decide jointly): a loopback server
  (`http://127.0.0.1:<port>/callback`) owned by `main.js` that captures the
  provider code and feeds it back to the Supabase JS client, or a custom
  protocol (`easytutor://`) registered with `app.setAsDefaultProtocolClient`
  plus `open-url` / `second-instance` handling. Either way the navigation
  guard must fail closed on unknown redirect origins.
- Session persistence across restart rides on `AsyncStorage`
  (`lib/supabase.ts:230`); on Electron that is the Chromium `localStorage`
  inside the app `userData` partition — verify a signed-in session survives
  a full quit/restart, and confirm no `expo-secure-store` native call is
  reachable from the web path (none found in source).

### W3 joint review — Opencode, 2026-12-12 (design only; no auth code landed)

Verified boundary (unchanged): `lib/authRedirect.ts:13-21` builds the URL;
call sites are `screens/auth/login.tsx:70` (sign-up), `:118` (OAuth),
`:152` (reset). Session detection is supabase-js's `detectSessionInUrl`
(auth-js 2.101.1 defaults: `flowType: 'implicit'`, `detectSessionInUrl: true`),
with the client created at `lib/supabase.ts:228-233` (`AsyncStorage`,
`persistSession: true`) and `onAuthStateChange` wired at
`app/_layout.tsx:241-265`. The packaged origin is now `app://easytutor`
(see W2) — still not a browser-redirectable `http(s)` origin.

Failure chain today (packaged): `Continue with Google` → `signInWithOAuth`
with `redirectTo=app://easytutor/` → supabase-js `window.location.assign` →
`will-navigate` denies the non-app origin and opens the provider URL in the
system browser → after Google, Supabase tries to 302 to `app://easytutor/`,
which the browser cannot load (and the allow-list likely rejects). The app
window never receives the session.

Recommended design (fail closed), for approval before implementation:

1. The main process starts an HTTP listener bound only to `127.0.0.1` on a
   fixed port (proposed `8765`) at startup. If the port is taken, desktop
   sign-in is disabled with an explicit error — never fall back to a random
   port, because an unlisted redirect must fail closed.
2. The preload bridge exposes only read-only values: the exact callback URL
   and a per-launch `state` nonce (passed from main via
   `webPreferences.additionalArguments`, not IPC).
3. `buildAuthRedirect` is extended at the real boundary: when
   `window.easytutorDesktop?.isDesktop` is true, the OAuth path returns the
   desktop callback URL only after validating it is exactly
   `http://127.0.0.1:<port>/auth/callback`; anything else throws (fail
   closed). Web (Vercel) and native behavior is unchanged.
4. `handleGoogle` uses `signInWithOAuth({ skipBrowserRedirect: true,
   queryParams: { state }, ... })` and asks the preload bridge to open the
   returned URL in the system browser. The bridge refuses non-`https` URLs.
5. The loopback handler accepts only `GET /auth/callback`, requires the
   one-shot `state` to match, answers with a static "return to EasyTutor"
   page, then loads `app://easytutor/#access_token=...` (implicit flow) so
   supabase-js consumes the session. It never logs the callback URL.
6. Owner console action: add exactly
   `http://127.0.0.1:8765/auth/callback` to the Supabase project's allowed
   Redirect URLs. Google's console already points at Supabase, so it should
   not need a change. Until this is configured the flow fails closed with an
   explicit sign-in error.

Open decisions for the owner:

- Flow: implicit (no shared client change; tokens briefly in a localhost URL)
  vs PKCE (`flowType: 'pkce'` in `lib/supabase.ts`; code instead of tokens;
  also changes web). Recommendation: PKCE, but it touches the shared auth
  boundary, so it needs explicit approval and a `test:auth-flow` run.
- Email confirmation / password reset: loopback only works while the desktop
  app is running. Keep those on the hosted web origin (current behavior) and
  document desktop as Google-sign-in-first, or extend loopback to them later.
- Fixed port value (8765 proposed) and who owns the Supabase console change.

Not done: no redirect code, preload bridge, IPC, or Supabase config changed.

## W4 — Platform shims + QA (this machine: static review + e2e smoke)

- Guards already in place, verify-only: haptics no-op (above), STT
  fail-closed `null`, TTS `onUnavailable`, NetInfo via
  `lib/useConnectionStatus.ts` (web implementation of
  `@react-native-community/netinfo`; no change expected), upload/PDF-DOCX
  extraction in-browser (`lib/documentExtractionPdf.ts`, proven in
  `CHANGELOG.md:340-343` for the 1.20.1 web verification).
- Extend desktop e2e: `tests/e2e/desktop-launch-smoke.spec.ts` on the
  `desktop-1280` project (launch + login render + no horizontal overflow),
  registered in `playwright.config.js` `testMatch`. Run via the existing
  `test:e2e:desktop` script. Fix only real failures.
- Verified 2026-12-13: `npm run test:e2e:desktop` → `2 passed (19.0s)`; PWA
  installability audit → 8/8 checks pass. Per-flow acceptance (quiz to
  completion, German flow, document upload, persisted `quiz_sessions` /
  `user_progress`) inside the *packaged* app is not proven — it needs W3 auth
  and a configured Supabase endpoint, so it is listed as open, not done.

## W5 — CI + evidence (this machine)

- `.github/workflows/desktop-release.yml`: `workflow_dispatch` + tag push,
  `npm ci`, build-time Supabase config export (repo secrets
  `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`; when absent the
  job emits an explicit `::warning::` that the installer is offline-only rather
  than shipping a silently degraded build), web export build, PWA asset audit,
  then a two-entry matrix that runs `desktop:dist:linux` on `ubuntu-latest` and
  `desktop:dist:win` on `windows-latest` (native, no wine) — each script ends
  with the asar file-by-file gate. Linux then installs `xvfb` and runs the
  packaged-app launch proof (`desktop:check`) against `release/linux-unpacked`
  before uploading `.AppImage`/`.deb`/`.exe`. Unsigned. YAML parse-checked; not
  yet dispatched (needs a push).
- Evidence under `docs/evidence/2026-12-12-desktop-shell.md`; update
  `STATUS.md` + `CHANGELOG.md` + README desktop section truthfully.

## Acceptance bar (per platform where applicable)

Install/launch; Google sign-in works; core Auto flow (quiz to completion)
works; German flow works; doc upload works; progress persists
(`quiz_sessions`/`user_progress`); no P0 crash; CI green;
README/STATUS/CHANGELOG/evidence updated. Evidence = command + observed
result. Nothing is "done" without a command/output pair.

### Status against the bar (2026-12-13)

| Item | State | Evidence |
| --- | --- | --- |
| Install/launch (Linux) | **PASS** | unpacked, AppImage and extracted deb payload each pass all 17 `desktop:check` assertions; AppImage also boots with no extra flags |
| Install/launch (Windows) | **PARTIAL** | NSIS `.exe` built; its `win-unpacked` payload boots under wine + Xvfb (`WIN SMOKE PASS`); installer UI and a real-Windows install are untested |
| Google sign-in | **OPEN (W3)** | no auth code written; `app://easytutor` is not an HTTP redirect origin; needs joint review + Supabase redirect allow-list |
| Auto quiz → completion | **OPEN** | web-level suite covers the flow; not re-proven inside the packaged app |
| German flow | **OPEN** | same as above |
| Document upload | **OPEN** | same as above |
| Persisted `quiz_sessions` / `user_progress` | **OPEN** | no `EXPO_PUBLIC_SUPABASE_*` repo secret, so installers run the app's declared offline mode |
| No P0 crash | **PASS** | 0 uncaught page errors, 0 unexpected console errors, 0 failed requests on every launch path |
| CI green | **OPEN** | workflow committed + YAML-validated, not dispatched |
| README/STATUS/CHANGELOG/evidence | **PASS** | this session's edits + `docs/evidence/2026-12-12-desktop-shell.md` |
