# Evidence — 2026-12-24 origin liveness breakthrough, Gate 5 settings, `D05` 503

**Mode:** credential-free public endpoints only. No `.env*` files read; no secret values printed.
The public `EXPO_PUBLIC_SUPABASE_ANON_KEY` was read from the deployed browser bundle
(`entry-f4f648d4af21722a503c903d37226977.js`) and held in a shell variable only; its value
never appears in this file, logs, chat, or git.

## 1. Gate 6 refined: origin healthy, assigned DNS edge IPs blocked

Default DNS on this network resolves `easytutor-ten.vercel.app` to `64.29.17.3` /
`216.198.79.3` (and DoH to `64.29.17.131` / `216.198.79.131`). TCP 443 to those
addresses times out, as does another `*.vercel.app` control domain. However, TCP 443
to other Vercel edge IPs is open, and pinning SNI/Host to those IPs reaches the real
production deployment with HTTP 200:

```text
$ curl --resolve easytutor-ten.vercel.app:443:76.76.21.98 https://easytutor-ten.vercel.app/
HTTP/2 200  1990B  0.704s  x-vercel-cache: HIT  x-vercel-id: cpt1::7wmw8-1798100853316-2b4e1a2c34d0
$ curl --resolve easytutor-ten.vercel.app:443:76.76.21.98 https://easytutor-ten.vercel.app/login
200 1990B 1.037s
$ curl --resolve easytutor-ten.vercel.app:443:76.76.21.98 https://easytutor-ten.vercel.app/manifest.json
200 989B 0.846s
$ curl --resolve easytutor-ten.vercel.app:443:76.76.21.98 \
    https://easytutor-ten.vercel.app/_expo/static/js/web/entry-f4f648d4af21722a503c903d37226977.js
200 1689971B 2.713s
```

Real `npm run smoke:live` script (unmodified) with a one-command diagnostic DNS override
to `76.76.21.98` (`NODE_OPTIONS=--require /tmp/opencode/dns-override.cjs`):

```text
PASS 200 1990B 1093ms https://easytutor-ten.vercel.app/
PASS 200 1990B  134ms https://easytutor-ten.vercel.app/login
PASS 200  989B  121ms https://easytutor-ten.vercel.app/manifest.json
PASS 200 1689971B 1258ms https://easytutor-ten.vercel.app/_expo/static/js/web/entry-f4f648d4af21722a503c903d37226977.js
[LIVENESS] all systems reachable
SMOKE_EXIT=0
```

**Conclusion:** the hosted EasyTutor origin is live and serves all four liveness URLs
(200, no Vercel Authentication challenge on this path). Gate 6's remaining failure is
the DNS-to-edge-IP routing from Daniel's ISP / current networks; the deployed bundle
`entry-f4f648d4...` still comes from `d614de6` (2026-12-15), so a post-merge deploy is
also required before hosted B10. Test normal DNS from a different ISP / mobile data;
if it still resolves to `64.29.17.x` / `216.198.79.x` unreachable blocks, Vercel support
or a custom domain with reachable edge assignment is the owner-owned fix.

## 2. Gate 5 — production Auth settings (read-only)

```text
$ curl -sS -H "apikey: $ANON" https://iypolnvuwgdxzxviyxqr.supabase.co/auth/v1/settings
{
  "external": { "email": true, "google": true, "anonymous_users": false, ... },
  "disable_signup": false,
  "mailer_autoconfirm": false
}
```

Public email signup is open, email confirmation is **required** (`mailer_autoconfirm:
false`), Google OAuth is enabled, anonymous users are disabled. Therefore a real
non-Daniel learner requires an email address Daniel controls (for confirmation and
re-login), or a Google account he authorizes. No fabricated/fixture user was created.
Owner: Daniel.

## 3. `D05` live hosted AI — FAIL CLOSED (503), real production defect

```text
$ curl -sS --max-time 45 -H "authorization: Bearer $ANON" -H "apikey: $ANON" \
    https://iypolnvuwgdxzxviyxqr.supabase.co/functions/v1/ai-proxy/health
{"ok":false,"error":"No allowlisted AI model is currently available for the configured key.","availableModelCount":11}
HTTP=503 TIME=0.979969s
```

What this proves:
- The rotated `GROQ_API_KEY` **is live and authenticated** against
  `https://api.groq.com/openai/v1/models` (11 models returned).
- `supabase/functions/ai-proxy/health.ts` intersects the live Groq model list with
  `MODEL_ALLOWLIST` and fails closed when the intersection is empty.
- Configured allowlist (`src/config/registry.ts:61`, mirrored in
  `supabase/functions/ai-proxy/index.ts`): `llama-3.1-8b-instant` (default),
  `llama-3.3-70b-versatile`. **Neither is available on the current Groq key/plan.**
- Consequence: hosted tutor replies will receive `503` until Daniel either provides a
  Groq key/plan with an allowlisted model, or decides to change the allowlist (a model
  and ADR-009 decision owned by Daniel, followed by code/CI/deploy).

No key value was read, printed, or written to any file.
