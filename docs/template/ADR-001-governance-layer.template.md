# ADR 001: Governed [DATA/PLATFORM] Access Layer

## Status

Accepted ([DATE]). First ADR in this repo — it fixes the vocabulary every
later ADR reuses.

## Context

[PRODUCT] needs [isolation/ownership/audit] enforced below UI and feature
code. Scattered direct `[PLATFORM]` access across UI, store, and feature
modules makes governance depend on developer discipline.

## Decision

Create `[GOVERNED_PATH]` as the approved governance layer:

- Reads resolve `[SCOPE]` before building a query; an unresolved scope fails
  closed (no rows), never opens to another tenant.
- Writes stamp owner + scope, then validate canonical ownership before
  persistence.
- Feature code enters through `[FACADE]`; only the facade and the layer's
  internals may import `[INTERNALS]`.
- UI/store/render layers never import the internals directly (boundary
  validator enforces this).

## Consequences

- New data access uses the facade, never raw platform calls.
- Legacy raw access is visible through the boundary validator and is migrated
  one layer at a time.
- Tests and background paths pass explicit ownership when ambient state is
  unavailable.

## Rejected alternatives

- Discipline-only governance (rejected — unenforceable, see Constitution
  Article I.1).
- Validating only in tests/demos (rejected — the gate must sit on the
  production path).
