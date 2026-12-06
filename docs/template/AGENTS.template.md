# AGENTS.md — [PRODUCT]

Read `CONSTITUTION.md` and `STATUS.md` first, every session, before touching this repo.
`STATUS.md` is the single source of truth for what is live / stubbed / blocked.

## Core principles (non-negotiable)

- Execution safety: fail closed, never fail open, no silent drops, enforcement at the real boundary
  (Constitution Article I).
- Governance: governed reads/writes go through `[GOVERNED_PATH]` with a resolved
  scope, never a magic string and never a direct platform call from UI
  (Constitution Article III; ADR-001).
- Honest docs: every unit writes its spec entry + evidence and updates `STATUS.md` + `CHANGELOG.md`
  (Constitution Article VI). Claims are verified, not trusted.
- Work sequentially in layers; finish one layer before starting the next (Constitution Article VII).

## Engineering conventions

- Strictest type/lint settings for the stack; the checker is authoritative and must stay at 0 errors.
- No untyped escape hatches in new code; known sites are a tracked backlog gap, not license to add more.
- External calls go through the reliability wrapper (timeout, retry, fallback, explicit source).
- Archive, never delete: dead code moves to `archive/` so it stays in history.
- Secrets never committed; local env files are ignored.

## Commands (green before push)

- `[GATES]` — every command listed here must pass. Current suite counts live in
  `STATUS.md`, never hardcoded here.

## Process (entry protocol)

1. **Context**: read `CONSTITUTION.md`, `STATUS.md`, `docs/adr/`, this file.
2. **Pre-implementation validation**: confirm the change is on a real, reachable path; run the boundary
   validator; refuse to insert protection anywhere but the true production path.
3. **Scoped execution**: ONE unit at a time; defensive programming (timeouts/retries); never modify
   stable logic unnecessarily.
4. **Post-implementation documentation**: spec entry, evidence, and
   `STATUS.md`/`CHANGELOG.md` updated.
5. **Verification**: all green-gate commands pass.
6. **Commit & push**: one concern per commit, descriptive messages; push only when green.

## Deterministic invariants

1. Spec-driven: no code without a spec entry (sprint/ADR/issue) first.
   Precedence: the newer record wins; a superseded ADR keeps its text with a
   header naming its replacement (Constitution §Precedence).
2. Boundary-safe: no UI direct platform calls; governed layer only.
3. Memory-persistent: every failure and lesson is recorded before moving on.
4. Verified: no completion without the full green gate.

## Operation & env safety

- Never print or log the contents of any env file holding real material. Existence checks only.
