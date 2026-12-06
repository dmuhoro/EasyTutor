# PORTING.md — Upgrading an existing codebase to governed execution

For repos that already ship (ShrinkMedia, TraderOS, Brianna's OS, Kay's
Wellness Centre, and siblings). The order matters: map first, enforce
second, migrate third. Never invert it.

## 1. Map the real path (read-only, one session)

1. Find where platform writes actually happen: search for the client import
   (`@supabase/supabase-js`, the payment SDK, the storage client).
2. List every file that reaches it. That list is the migration backlog.
3. Write it down as ADR-001 (copy the template, fill in the real paths).
   No code changes in this step.

## 2. Add the validator before the facade (fail-safe order)

Start with a **record-only** pass so the gate cannot break a green tree:

```js
// shape: one rule per forbidden shape, each with dirs + message
const FORBIDDEN_IMPORTS = [
  {
    pattern: /from ['"]@supabase\/supabase-js['"]/,
    message: 'Direct platform import. Use [FACADE] instead.',
    dirs: ['app', 'components', 'screens', 'hooks', 'store', 'lib'],
  },
  {
    pattern: /from\s+['"][^'"]*governed-internals['"]/,
    message: 'Direct governed-internal import. Use [FACADE] instead.',
    dirs: ['app', 'components', 'screens', 'hooks', 'store'],
  },
];
```

1. Add the validator with the facade rule in **warn/list mode**; run it;
   record the count in `STATUS.md` known gaps.
2. Flip it to fail-closed (`process.exit(1)`) only when the count is zero or
   every remaining hit has a named owner + date.
3. Add the `no-explicit-any` equivalent the same way: warn while the backlog
   exists, error once it is clean.

## 3. Insert the facade at the true boundary

1. Create `[FACADE]`: thin functions that resolve scope, stamp ownership,
   and delegate to the existing query/write code. Move code, don't rewrite it.
2. Migrate callers one layer at a time (UI first, engines second), one commit
   per layer, green gate per commit.
3. Archive, never delete: dead paths move to `archive/` with `git mv`.

## 4. Adopt the docs spine

1. Copy `CONSTITUTION.template.md` → `CONSTITUTION.md`; keep Articles I and
   VI verbatim, adapt II–V to the product.
2. Copy `AGENTS.template.md` → `AGENTS.md`; fill in `[GATES]` with the repo's
   real commands.
3. Copy `STATUS.template.md` → `STATUS.md`; fill the table from observed
   gate runs, not memory.
4. From then on: every change needs a spec entry + evidence + STATUS/CHANGELOG
   update, same as EasyTutor Sprint 108.

## 5. Traps

- **Enforcing before mapping** produces a gate that passes while the real
  path stays unguarded — exactly what Article I.1 forbids.
- **Migrating stable logic to satisfy the gate** — fix the gate or record the
  exception instead.
- **Copying EasyTutor product code** (portals, quiz engines, RLS migrations).
  Port the mechanism; the product stays home.
