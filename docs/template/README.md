# Repo Governance Template Kit

Portable starter kit extracted from EasyTutor (Sprint 108). It carries the
**mechanism**, not the product: drop these files into a new repo or an
existing codebase and adapt the bracketed tokens. Nothing here imports
EasyTutor product code.

## Files

| File | Purpose |
|---|---|
| [CONSTITUTION.template.md](CONSTITUTION.template.md) | Highest-authority engineering rules, with Precedence section |
| [AGENTS.template.md](AGENTS.template.md) | Agent entry protocol: context → validate → execute → document → verify |
| [STATUS.template.md](STATUS.template.md) | Single source of truth for live / stubbed / blocked |
| [ADR-001-governance-layer.template.md](ADR-001-governance-layer.template.md) | First ADR: where the governed boundary lives |
| [PORTING.md](PORTING.md) | Upgrade guide for existing codebases |

## New project (5 steps)

1. Copy this directory's five files into the new repo root (`CONSTITUTION.md`,
   `AGENTS.md`, `STATUS.md`, `docs/adr/ADR-001-*.md`) and replace
   `[TOKENS]` with the product's names.
2. Name the one governed boundary (DB layer, API client, payment writer —
   whatever the product's real enforcement point is) in ADR-001.
3. Write the boundary validator: one script that fails closed when a
   render/UI file reaches past the facade. Start from the two-rule shape in
   PORTING.md §2.
4. Add the `no-explicit-any`-equivalent rule for the stack (warn first if a
   backlog exists, error once it is clean).
5. Record the first green gate in `STATUS.md` before any feature work.

## Existing codebase (see PORTING.md)

Short version: map the real path, put one facade in front of it, add the
validator as warn/record first, flip it to fail-closed, then migrate
callers one layer at a time. Never modify stable logic to satisfy the new
gate — fix the gate or record the exception.

## Tokens to replace

`[PRODUCT]` product name · `[PORTALS]` tenant/scope values (or delete) ·
`[GOVERNED_PATH]` facade path · `[INTERNALS]` guarded module names ·
`[GATES]` green-gate commands · `[OWNER]` human owner of blocked items.
