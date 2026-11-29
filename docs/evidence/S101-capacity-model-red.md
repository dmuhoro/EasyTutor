# Sprint 101 W3 — GT-18 / E16-T1 capacity model (fail-closed, RED by design)

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_101_pilot_to_90.md`
**Branch base:** `main` `d741fc6` (after PR #102)

## Provenance (values by source, never assumed)

`docs/operations/capacity-provenance.json` is versioned and names its sources:

| Value | Source | Status |
|---|---|---|
| 200 calls/user/day | `docs/evidence/DEC-05.md` | ratified default matching the live proxy |
| 1000 output tokens/call | `docs/evidence/DEC-05.md` | ratified default matching the live proxy |
| 200,000 recorded tokens/day | `docs/evidence/daniel-D07.md` | owner-supplied, `VERIFIED-LOCAL` |
| provider tier sign-off | `docs/evidence/blocked/daniel-D16.md` | **BLOCKED** — `tierConfirmed: false` |

The CLI refuses to run if any source file or the D16 record is missing, if the
schema is wrong, or if a value is not a positive integer. It does not invent a
tier from an unconfirmed number.

## Observed RED run (real provenance)

```
node scripts/ops/capacity_model.mjs --learners 100
Capacity model — learners=100, calls/user/day=200, output tokens/call=1000
Demand = 100 × 200 × 1000 = 20000000 output tokens/day
Recorded allowance = 200000 output tokens/day (docs/evidence/daniel-D07.md)
CAPACITY GATE FAILED — provider tier is not sign-off confirmed (D16 is blocked;
docs/evidence/blocked/daniel-D16.md); demand exceeds recorded allowance by
19800000 output tokens/day.
EXIT=1
```

This is the expected failure: it exposes a real capacity gap rather than being
tuned to pass. `--learners=0` and `--typo` are rejected with explicit errors; no
argument can override the provenance or lower the demand.

## Green control (labelled fixtures, not a real claim)

`tests/ops/capacityMath.test.ts` exercises pure integer helpers:
- **GREEN fixture** — 1 learner × 200 × 1000 = 200,000 against 200,000 → `pass: true`.
- **RED fixture** — 10 learners → 2,000,000 against 200,000 → `shortfall: 1,800,000`, `pass: false`.
- Zero, negative, fractional and non-finite inputs all throw.
- `Test Files 1 passed (1)`, `Tests 4 passed (4)`.

The 100-learner CLI demand (20,000,000/day) is likewise computed with integers
only; no float, rounding or hidden default is involved.

## Gate placement

`npm run capacity:check` is added for convenience but is **not** in blocking CI.
The register's acceptance command (`node scripts/ops/capacity_model.mjs
--learners 100`) is expected to stay RED until D16 is signed off by the owner and
a tier large enough for the pilot is confirmed. `GT-18` and `E16-T1` are **not
promoted**, and no spend, uptime or capacity claim is made.

## Not claimed

No provider tier, no committed spend, no readiness promotion, no APK rebuild,
no hosted call and no device proof. Exact ratchet moved from 124 files / 660
tests to 125 files / 664 tests in the same change.
