# STATUS — [PRODUCT]

Single source of truth for what is **live**, what is **stubbed**, and what is **blocked**.
Claims are verified against the code and gates this session, not trusted from history.

**Version:** [VERSION] · **Last verified:** [DATE] ([OWNER])

> Counts, scores, and gate outputs below are re-measured, never copied. A figure
> without a command and a date is not a claim.

## Current state at a glance

One paragraph: what the product does end-to-end today, and the single biggest
unproven item.

| Area | State | Evidence |
|---|---|---|
| [area] | **LIVE / PARTIAL / STUBBED / BLOCKED (owner: [OWNER])** | [evidence file] |

Use exactly these states: **LIVE** (proven on the real path), **PARTIAL**
(works with named gaps), **STUBBED** (placeholder, fails closed), **BLOCKED**
(outside the repo — credential, device, human decision — with the owner's name).

## Gates run this session (local)

| Gate | Command | Result |
|---|---|---|
| Typecheck | [cmd] | ✅ / ❌ + output |
| Lint | [cmd] | ✅ / ❌ + output |
| Tests | [cmd] | ✅ file/test counts |
| Boundaries | [cmd] | ✅ 0 violations |
| Build/export | [cmd] | ✅ exit 0 |

## Gates RED (reproduced, not hidden)

Every red gate gets a row: what failed, the exact error, and whether it is a
product defect, a harness defect, or an environment block. Never delete a red
row to look green — resolve it or carry it.

## Known gaps

- Untyped/unsafe sites remaining (backlog, not license).
- Green-gate figures that are host-sensitive (record the variance, keep the gate).
