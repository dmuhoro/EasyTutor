# Sprint 109 — Port governed execution to five sibling codebases

**Date:** 2026-12-06
**Status:** PLANNED — not executed. Session shell broken (`bubblewrap` setup
failure), and sibling repos are outside this session's filesystem policy, so
no read, gate, or commit was possible here.
**Repos (owner-named):** Software-Factory, DataBank, Daftari, TraderOS, Brianna-s-OS.
**Decision carried from Sprint 108:** full port, named repos first.

## Per-repo execution order (same sequence every repo, one repo at a time)

For each repo, work inside that repo root. One concern per commit, pushed
only when that repo's own gate is green.

### Step 0 — Map the real path (read-only, no code changes)

```sh
cd ~/workspace/projects/<REPO>
ls && cat package.json | head -60
rg -l --glob '!node_modules' --glob '!archive' \
  -e '@supabase/supabase-js' -e 'firebase' -e 'mongoose' -e 'prisma' \
  -e 'stripe' -e 'openai' -e 'anthropic' | head -40
```

Record: platform client(s), every file that reaches them, the repo's test /
lint / build commands. This list is the migration backlog. Commit nothing yet.

### Step 1 — Docs spine (commit 1)

Copy from EasyTutor `docs/template/`, renaming on arrival:

```sh
cp ~/workspace/projects/easytutor/docs/template/CONSTITUTION.template.md CONSTITUTION.md
cp ~/workspace/projects/easytutor/docs/template/AGENTS.template.md AGENTS.md
cp ~/workspace/projects/easytutor/docs/template/STATUS.template.md STATUS.md
mkdir -p docs/adr
cp ~/workspace/projects/easytutor/docs/template/ADR-001-governance-layer.template.md \
  docs/adr/ADR-001-governance-layer.md
```

Fill tokens from the Step-0 map: `[PRODUCT]`, `[GOVERNED_PATH]`, `[GATES]`,
`[OWNER]` = Daniel. Keep Constitution Articles I + VI verbatim.

Commit: `docs(governance): adopt governed-execution spine (constitution/agents/status/adr-001)`

### Step 2 — Validator in record mode (commit 2)

Add the two-rule boundary script from `docs/template/PORTING.md` §2 pointed
at that repo's real client + facade path. Run it, record the hit count in
`STATUS.md` known gaps. Flip to fail-closed only at zero hits (or named
owner + date per hit).

Commit: `feat(gates): boundary validator (record mode, N hits tracked)`

### Step 3 — Facade + migration (one commit per layer)

Thin facade over the existing query/write code (move, don't rewrite).
Migrate callers UI-first, engines-second. Archive dead paths with `git mv`.

### Step 4 — `any`/untyped equivalent

Warn while backlog exists, error once clean — same shape as EasyTutor
`eslint.config.mjs` Sprint-108 rule, translated to the repo's stack.

## Also pending (blocked on the same shell)

- EasyTutor green gate + Sprint-108 commits (4 commits, plan in Sprint 108).
- Standalone `governance-template` repo (`git init` + initial commit).

## Rule

No cross-repo commits from inside EasyTutor. Each repo's commits are made
with that repo as cwd, so authorship and history stay correct.
