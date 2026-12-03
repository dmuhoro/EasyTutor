# Android Device Proof Attempt — 2026-12-03

## What was attempted

### Android end-to-end run on real device

**Device connected:** `49IZ6DJ7SONNQOBE` (adb reports `device` state)

**Tooling available:** expo, eas, adb, gradlew, android/ directory present

**Build attempt:** `npx expo run:android` — **FAILED**

**Failure reason:** Java toolchain missing compiler. System has Java 21 (`java-21-openjdk-amd64`) and Java 25 (`java-25-openjdk-amd64`) installed, but both are JRE-only — neither provides `javac`. Gradle requires `JAVA_COMPILER` capability.

```
/usr/lib/jvm/java-25-openjdk-amd64 does not provide the required capabilities: [JAVA_COMPILER]
```

**APK installation (existing build):** Installed Sprint 99 preview APK (`093a6494`, build `2bc96cd4-60fb-4f7b-ab50-7881785d29af` from `main` `71b388f`) to device:

```
adb -s 49IZ6DJ7SONNQOBE install -r /tmp/daniel-muhoro/eas-cli-nodejs/eas-build-run-cache/07e337b0-6ea7-4ab7-92be-5610afacf1de_093a6494-fdf6-4b80-ae42-c32ca1433460.apk
→ Success
```

**App launch:** `com.danielmuhoro.easytutor/.MainActivity` launched successfully on device:

```
adb -s 49IZ6DJ7SONNQOBE shell am start -n com.danielmuhoro.easytutor/.MainActivity
→ Starting: Intent { cmp=com.danielmuhoro.easytutor/.MainActivity }
   Warning: Activity not started, intent has been delivered to currently running top-most instance.
```

**Limitations (honest, not claimed as complete):**
- Installed APK is Sprint 99 preview build from `main` `71b388f`, **not** a fresh build from current `main` `b36ce2d4`. Current main cannot be built to APK locally (no JDK compiler).
- E2E flows cannot be verified from CLI — no screen interaction possible. Monkey event injection sent 1 event but no UI state can be observed.
- This is a preview build, not a Play Store release or production artifact.
- No native touch/accessibility walkthrough performed (requires device interaction).

## Blocked items (owner/decision-gated, not attempted as code)

| Task | Blocker | Required to unblock |
|---|---|---|
| Physical PWA install proof + native touch/accessibility walkthrough | Layer C (native reminders) blocked | Owner-approved copy/cadence/opt-out + device proof |
| G-29 sw/fr text-expansion review | Owner-gated | Daniel's review |
| Mobile Lighthouse ≥ 80 | Decision-gated | Daniel's decision (currently below 80 floor) |
| Hosted/live AI proof vs real Supabase + Ollama | Constitution Article I (fail closed, no hosted writes/secrets) | No hosted writes permitted; AI provider credential not in local env |

## Constitution compliance

- No hosted writes, migrations, secrets, or functions attempted
- No `.env.local` contents read, printed, or committed (name-only checks only)
- No learner data used
- No fake capability claimed — Sprint 99 APK install is documented as preview, not production
- Tree remains clean on `main` `b36ce2d4`
