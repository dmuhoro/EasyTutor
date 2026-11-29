# Sprint 101 L5 — native reminders are BLOCKED (device + owner)

**Date:** 2026-11-29 · **Commit scope:** one concern — honest handover of a blocked capability.
**Branch:** `feat/daily-german-learning`, base `facf22c`.

## Observed state

- `grep -R "expo-notifications|Notifications\\.|scheduleNotification|useNotification"` across
  `*.ts`, `*.tsx`, `*.json` and `*.js`: **no matches**.
- No notification screen, toggle, permission prompt, scheduling job or delivery receipt exists in
  the shipped source tree.
- ADR-011 and `sprints/sprint_101_german_daily_learning_spec.md` L5 require a device and owner
  proof before any reminder work starts.

## Decision

**BLOCKED (device + owner).** No stub, no fake toggle, no disabled-looking control, no
capability claim and no notification dependency was added. The daily German loop is usable
without reminders; a learner opening the app sees due reviews and the pack-backed drill today.

## Owner action required to unblock

1. Supply a target device (or an equivalent device proof approved by the owner) for permission,
   scheduling and delivery verification.
2. Approve the reminder copy, cadence defaults and opt-out behaviour in a new spec/ADR entry.
3. Only then implement in a separate layer with an observed red control, real-path delivery proof
   and a fresh full gate.

## NOT CLAIMED

- No notification permission granted, no schedule stored, no delivery verified, no reminder UX
  shipped, no offline German voice, no hosted AI live call, no CI URL, tag or release.
