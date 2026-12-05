# Auth config + Supabase project truth (read-only findings)

**Date:** 2026-12-04 · **Scope:** web export + device/Native auth rail · **No writes performed**
**Verdict:** ⛔ the current `dist` **cannot authenticate by construction**. It was exported
against `http://127.0.0.1:54331`, and the client refuses any non-HTTPS URL, so the
Supabase client is `null` before a credential is ever checked. Separately, the hosted
project enforces email confirmation. Both are config facts, not user-data failures.

## 1. Which project is which (observed)

| Signal | Observed |
|---|---|
| `supabase/.temp/linked-project.json` | `ref: iypolnvuwgdxzxviyxqr`, name `easytutor` |
| `docs/security/live-db-drift.md` | live project `iypolnvuwgdxzxviyxqr` holds 12 tables; repo holds 34 |
| `docs/handoffs/EXECUTIVE_PROMPT_S100.md` | `iatzrqsjgtqamtdkxnuq` created as **staging**; "no code or config in the repo points to it" |
| `.env.local` | host `http://127.0.0.1:54331` (local stack) |
| `.env.local.prod_backup` | host `https://iypolnvuwgdxzxviyxqr.supabase.co` |
| repo grep for `iatzrqsjgtqamtdkxnuq` | docs/sprint only — **0 code/config/env references** |

So: `iypolnvuwgdxzxviyxqr` is the linked/live project; `iatzrqsjgtqamtdkxnuq` is a
staging ref that exists on paper but has no wired secrets or config.

## 2. Hosted project settings (anonymous `/auth/v1/settings`, iypoln)

Only booleans are reported; no key or value is printed.

| Setting | Value | Meaning |
|---|---|---|
| `external.email` | `true` | email/password sign-in is on |
| `external.google` | `true` | Google OAuth provider is on |
| `mailer_autoconfirm` | **`false`** | a new email user **must confirm** before login |
| `disable_signup` | `false` | public sign-up is open |

Consequence: a freshly created email user that has not clicked its confirmation link
will be rejected at login — by design. That is not "email is broken".

## 3. Why the earlier "email broken" result was misleading

The earlier login probes used the literal strings `<test-email>` / `<test-password>`
(placeholders that were never replaced). Supabase correctly answered
`400 email_address_invalid`. That response says nothing about a real user's address;
it is exactly what an invalid placeholder should produce. The fixture file still
contained those placeholders at the start of this batch:

```
mode=600  keys=[email,password]  emailPlaceholder=true  passwordPlaceholder=true
```

## 4. Why the installed PWA shows "OFFLINE MODE"

The exported JS hardcodes the local stack URL:

```
dist/_expo/static/js/web/__common-*.js:  "http://127.0.0.1:54331"
dist/_expo/static/js/web/entry-*.js:     "http://127.0.0.1:54331"
```

and `lib/supabase.ts:34-41` requires an `https:` URL:

```ts
function isValidSupabaseUrl(value: string): boolean {
  const parsed = new URL(value);
  return parsed.protocol === 'https:' && parsed.hostname.length > 0;
}
```

`createSupabaseClient()` returns `null` whenever `urlValid` is false
(`lib/supabase.ts:212-224`). On a phone, `127.0.0.1` is also the phone itself, so even
if the scheme were allowed there is no backend there. The offline badge is the app
failing closed on missing config — it is **not** evidence that hosted auth is down.

## 5. New user location

The UID supplied this batch, `5767c7e4-8740-4815-bafa-cde551b1c917`, has **0 rows** in
the local Supabase `auth.users` table (name-only check, no email read). Therefore it was
created on a **hosted** project. Which hosted ref is still unconfirmed:

- `iypolnvuwgdxzxviyxqr` is the only hosted project with a wired public key in this repo.
- `iatzrqsjgtqamtdkxnuq` has no key in the repo, so a build cannot target it today.

## 6. What must change before the authenticated loop can run

1. **Point a build at a hosted HTTPS project** (public URL + public anon key, passed as
   env at build time — no file edit, no value printed).
2. **Provide real test credentials** in the mode-600 file (replace the `<...>`
   placeholders), and confirm the user's email if `mailer_autoconfirm` is false.
3. **Confirm which hosted ref holds the UID** so the build targets the same project.

No hosted write, user creation, migration, or service-role call was made by the agent.
