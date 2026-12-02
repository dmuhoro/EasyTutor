# Sprint 104 — truthful runtime and device metrics

Date: 2026-12-02. Spec before implementation for G-27 runtime profiler debt.

## Objective

Remove invented hardware, battery, storage, network-speed, memory-pressure,
and execution-usage values from the live `HybridInferenceRouter` →
`HybridRuntime` path. Report only measurements available from the current
platform and represent the rest as unavailable. Missing measurements must not
be interpreted as a healthy device or a proven resource budget.

## Acceptance

1. `DeviceProfiler` has no mock defaults and reads connectivity from the
   existing NetInfo adapter. Unavailable device metrics are nullable.
2. Network status does not invent latency, bandwidth, or reliability values;
   unknown connectivity is `degraded` and confirmed disconnected is `offline`.
3. Execution usage and memory pressure expose unavailable state rather than
   zero/100% placeholders. Scheduler concurrency remains enforced by its own
   actual active-execution map.
4. Unknown capabilities use conservative configured limits and emit an
   explicit warning; no metric is described as measured unless it was read.
5. Tests exercise the runtime profiler/policy/budget path, including offline
   and unknown states. No test weakens existing path assertions.
6. Sprint evidence, tracker, STATUS, CHANGELOG, and full gates are updated.

## Completion record (2026-12-02)

Implementation and focused tests are complete. The first full-suite attempt found
that eager NetInfo import broke the lazy learning-port graph; the adapter is now
loaded only at the connectivity sampling boundary, and import/read failure maps
to unknown connectivity. The corrected tree passed typecheck, full lint (0
errors / 106 warnings), all 137 Vitest files / 756 tests, architecture
validation, QA runner, dependency-cycle analysis (13 orphan warnings), and Expo
web export. Full command-level results and scope limits are in
`docs/evidence/sprint104-g27-truthful-runtime.md`.

G-27 is **PARTIAL**, not DONE: fabricated live metrics and local inference
success-shaped fallbacks are removed, while the broader repository marker audit
and cleanup remain open.

## G-28 completion record (2026-12-02)

Follow-on lint and orphan debt was cleared in the same sprint. Full lint moved
from 106 warnings to **0 errors / 0 warnings**; 96 were dead bindings and 10
exposed real defects that were fixed with failing-first tests: the `paths()`
cycle guard, fail-closed ownership/query errors, queued-event `user_id`
attribution, validated `recordAgeVerification`, mastery-grounded
`estimateTimeToGoal`, and quiz difficulty seeded from stored mastery. The
dependency graph was strengthened (`tsPreCompilationDeps`) so type-only imports
count; `no-orphans` fell 13 → 6, and the remaining 6 are genuine unwired modules
recorded (not deleted) in `docs/evidence/sprint104-g28-lint-debt.md`. Suite is now
138 files / 759 tests. See that evidence file for exact command results.

## Guardrails

- The production path is `HybridInferenceRouter` → `HybridRuntime` → policy,
  budget, and scheduler; changes must apply there.
- Do not add hardware APIs or dependencies that are unavailable in Expo Go or
  cannot be exercised in this environment.
- Do not turn unknown telemetry into success-shaped values. Keep learner-facing
  AI routing governed by the canonical provider selector (ADR-010).
- Preserve ADR-006 portal context and ADR-007 orchestration ownership.
