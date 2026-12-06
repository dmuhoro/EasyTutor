# Constitution — [PRODUCT]

> Highest-authority engineering governance for this repository. Where this
> document and another ecosystem document disagree, this repository's source
> of truth is this document.

## Preamble

[PRODUCT] exists to [one-sentence purpose]. Its non-negotiable posture is
**execution safety**: [why a silent failure hurts here — lost data, wrong
charges, mistrust]. Every article below makes "fail closed, never fail open"
concrete for this product.

---

## Article I — Execution-Safety Guarantees

1. **Never let code claim a protection it does not provide.** A gate that can
   pass while the real path stays unguarded is worse than no protection.
2. **Enforcement lives at the real boundary.** Before any "wire X into the
   path" acceptance, read the code, find the true path, and insert protection
   there — never only in a helper the tests use.
3. **Fail closed, never fail open.** Defaults refuse. When unsure, choose the
   conservative outcome.
4. **Proof must exercise the real path.** A unit test of a standalone engine
   does not prove wiring. Tests must assert the real boundary is guarded.
5. **Say no early, loudly.** If a plan inserts protection at the wrong point
   or expands scope against its own constraints, say so before executing.
6. **No silent drops.** Rejections are explicit: the caller gets a clear
   reason and an audit record.

## Article II — Data Integrity

1. Derived facts (totals, streaks, scores) are computed deterministically in
   one layer; presentation narrates — it never fabricates state.
2. Local-first where offline matters: the device store is the source of truth
   while offline; sync is idempotent. No record is marked synced until the
   write path succeeds.
3. Deleting state is explicit: no user-data path clears data without a
   labeled, confirmed action.

## Article III — Tenant/Scope Isolation (delete if single-tenant)

1. Every governed read/write resolves a scope ([PORTALS]) through one named
   function — never a hardcoded magic string.
2. A query whose scope cannot be resolved fails closed (no rows), never opens
   to another tenant.
3. The platform's access control is the last line of defense; the app's
   governed layer is the first. Both must agree.

## Article IV — External-Service Integrity (AI, payments, etc.)

1. External calls go through one reliability wrapper (timeout, retry,
   fallback) and report the source actually used.
2. A failed or timed-out call never pretends to be an answer. The user sees a
   clear retry/fallback state.

## Article V — Security

1. Secrets are never committed. Env files holding real material are ignored.
2. Any future auth/payment surface is server-side, fail-closed by default.

## Article VI — Testing & Evidence

1. Green before push: `[GATES]` — all must pass.
2. New logic has adversarial tests — the forbidden path is tested, not just
   the happy path. Never weaken a test to make a build pass.
3. Every unit of work writes its spec entry + evidence before it is done, and
   updates `STATUS.md` + `CHANGELOG.md`.
4. "What's live / stubbed / blocked" claims in `STATUS.md` are stated and
   verified, not trusted.

## Article VII — Pareto Execution

1. Work sequentially in layers; finish one layer before starting the next.
2. Solve the 20% that delivers 80% of value before polishing the long tail.
3. Honesty over optimism: closing one gap never means "risk is complete" —
   record what remains in `STATUS.md`.

## Precedence

When two records disagree, the newer one wins and the older one must say so.
An ADR that is superseded keeps its text but carries a header naming the ADR
that replaces it. Silence is never precedence — an unsigned note, a stale
count, or an unmarked duplicate does not override a ratified record.

## Ratification

Ratified [DATE]. Amended only by a new spec entry, never by editing history.
