# Sprint 104 — G-27 truthful runtime evidence

Date: 2026-12-02  
Scope: live runtime telemetry and offline inference truthfulness.  
Working tree: feature-branch evidence snapshot; results below are local and are
not a claim of a pushed or CI-verified commit until CI runs on the PR head.

## Changes verified

- `DeviceProfiler` reads connectivity through a lazy NetInfo import. A confirmed
  online/offline state is distinguished from unknown reachability. If the
  platform adapter is unavailable or throws, the profile remains unknown.
- RAM, storage, battery, CPU/GPU, network speed, bandwidth, latency, reliability,
  memory pressure, and current resource use are unavailable (`null`) unless
  observed. Static execution limits are labelled as configured caps, not device
  measurements. Unknown state selects conservative budgets and explicit warnings.
- The scheduler enforces concurrency using its live active-execution map. It no
  longer fabricates memory pressure or inferred battery state.
- Local inference only returns a cached result. Missing cache/model and
  unsupported offline operations fail explicitly; no synthetic lesson, quiz,
  assessment, or recommendation is returned as a successful inference.
- `tests/runtime/truthful-device-metrics.test.ts` exercises actual connectivity,
  offline/unknown state, conservative inference policy, unavailable resource
  values, and budget warnings. `tests/runtime/local-inference-fail-closed.test.ts`
  proves cache misses and unsupported operations fail closed.

## Verification results

Commands executed on the current worktree:

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS — 0 TypeScript errors |
| `npm run lint` | PASS — 0 errors, 106 warnings |
| `npm test` | PASS — 137 files, 756 tests |
| `node scripts/architecture/validate_boundaries.js` | PASS — no architecture violations |
| `npm run lint:cycles` | PASS — 0 errors, 13 existing orphan warnings, 367 modules |
| `node scripts/qa/qa_runner.js` | PASS — typecheck, architecture, governance, and full flow suite |
| `npm run build` | PASS — Expo web export and PWA asset injection |

Targeted runtime tests passed 7/7. The first integration run exposed a real
module-load regression: eager NetInfo import broke the lazy learning-port
orchestrator graph. NetInfo was moved to the sampling edge; its failure is
handled as unknown. The progress flow and runtime tests then passed, followed
by the complete suite and QA runner.

## Limits and remaining work

G-27 remains **PARTIAL**. This closes fabricated runtime metrics and fake local
inference success on the reviewed execution paths. It does not clear all
semantic TODO/STUB/PLACEHOLDER/MOCK/FAKE markers in the broader repository. The
106 lint warnings and 13 orphan warnings are separately tracked under G-28.
No physical device or hosted AI provider was available or claimed for this
verification.
