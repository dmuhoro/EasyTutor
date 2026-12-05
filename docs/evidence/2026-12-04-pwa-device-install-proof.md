# PWA installed on a physical Android device — observed proof

**Date:** 2026-12-04 · **Rail:** PWA / device · **App state:** `v1.19.0`, `main` @ `00473ad`
**Verdict:** ✅ **install proven** — Chrome created and installed a WebAPK, and the
installed app launches in a standalone window (no browser URL bar) rendering the
EasyTutor shell. Offline shell rendering observed via the app's own offline badge.
Authentication inside the installed app is **NOT** proven (blocked — see bottom).

## How the app was served

The exported SPA was served with the project server, not a generic static server:

```
node scripts/serve-dist-spa.mjs --serve     # PORT=8088, SPA fallback
curl -o /dev/null -w '%{http_code}' http://127.0.0.1:8088/login   # 200
adb reverse tcp:8088 tcp:8088
```

The earlier `python3 -m http.server` attempt returned **404** for `/login` because it
has no SPA fallback; that is why the project server is mandatory for device testing.

## Pre-install contract checks (served document)

| Check | Observed | Result |
|---|---|---|
| `GET /login` | HTTP 200, app shell (`id="root"`) | PASS |
| `<link rel="manifest">` | present, resolves to `/manifest.json` | PASS |
| `GET /manifest.json` | HTTP 200 | PASS |
| `display` | `standalone` | PASS |
| name / short_name | `EasyTutor` / `EasyTutor` | PASS |
| icons | `/icons/icon-192x192.png` (192x192), `/icons/icon-512x512.png` (512x512), both `any maskable` | PASS |
| screenshots | narrow 390x844 + wide 1280x800 declared | PASS |
| service worker | registration scope `http://127.0.0.1:8088/`, state `activated`, script `/service-worker.js` | PASS |
| theme / background | `#0d0f12` / `#0d0f12` | PASS |

Local headless check (390x844) against the served export:

| Control | Size (px) | ≥44px |
|---|---|---|
| `SIGN IN` button | 61 x 44 | PASS |
| `CREATE ACCOUNT` button | 118 x 44 | PASS |
| Email input | 226 x 64 | PASS |
| Password input | 226 x 64 | PASS |

## Install (physical device)

Device: `49IZ6DJ7SONNQOBE` (`25078RA3EA`, Android 16), Chrome 158.0.8127.107.

1. Opened `http://localhost:8088/login` in Chrome on the device.
2. Chrome menu → **Install and create shortcut** → dialog showed **Install** and
   **Create shortcut**; **Install** selected.
3. WebAPK was created by the system:

```
package:org.chromium.webapk.a4b64a6ada62937ad_v2
versionCode=1  versionName=1  minSdk=24  targetSdk=33
firstInstallTime=2026-12-04 15:12:45
```

4. Launching the installed app resolves to a **standalone WebAPK task**:

```
Task{9c7275a #2620 ... A=10300:org.chromium.webapk.a4b64a6ada62937ad_v2 ... visible=true}
mCurrentFocus= ... com.android.chrome/org.chromium.chrome.browser.webapps.SameTaskWebApkActivity
```

5. Screen capture of the installed launch renders the EasyTutor sign-in surface with
   the app's **`OFFLINE MODE · PAVED LOCALLY`** badge and no browser URL bar — the
   service worker shell is serving the route from cache.

## Evidence files

- `docs/evidence/img/2026-12-04-pwa-install-dialog.png` — Chrome **Install / Create shortcut** dialog.
- `docs/evidence/img/2026-12-04-pwa-webapk-launch.png` — first launch of the installed WebAPK.
- `docs/evidence/img/2026-12-04-pwa-standalone-offline-shell.png` — standalone render with offline badge.

## Mobile Lighthouse (measured, not a pass)

Measured against the served export on this machine, preset `mobile`, headless Chrome,
Lighthouse **13.6.0**:

| Metric | Value |
|---|---|
| Performance score | **37 / 100** |
| FCP | 0.6 s |
| LCP | 18.8 s |
| TBT | 3,840 ms |
| CLS | 0 |
| Speed Index | 9.3 s |

This is **below the 80 floor** and is recorded as a failing measurement, not as a
gate pass. No threshold was lowered and no score was re-rolled to hide it.

## What this does NOT prove

- **No authenticated flow** inside the PWA: the test-credential file still contains
  literal placeholders (`<...>`), so it is not a usable login. See the credential
  blocker in this batch.
- **No offline data round-trip** (read/write against Supabase) — only the cached shell.
- **No native (APK) proof** in this document — that is the separate Android build step.
