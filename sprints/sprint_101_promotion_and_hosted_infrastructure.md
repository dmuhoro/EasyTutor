# Sprint 101 — promotion proof and hosted infrastructure

**Date:** 2026-11-29 · **Spec chain:** `sprints/sprint_101_german_daily_learning_spec.md`,
`sprints/sprint_101_pilot_to_90.md`, `docs/adr/ADR-011-german-language-track.md`.
This is a documentation/verification layer: no product code is changed.

## Owner directive interpreted narrowly

The owner authorised the six owner-gated follow-ups from the post-release handover.
Execution was limited to tasks that can be proven at a real boundary without
inventing credentials, third-party rights, device state or human content review.

## Layer 1 — PR and CI proof · DONE

- PR #105 merged the tagged German line into `main`; green CI run
  `46292889285` on merge SHA `485bd79118bab52571e847562fe111676c5ea9ea`.
- PR #107 prepared source version `1.18.0`; green CI run `46294311104` on merge
  SHA `71b388fdf84b5d28e416fcc6f65ac08f703ea507`.
- PR #106 was closed as a duplicate; its failed Vercel preview check was not
  treated as a production failure.
- Evidence: `docs/evidence/S101-promotion-ci-deployment.md`.

## Layer 2 — hosted Supabase migration · VERIFIED

- Remote migration history includes `20261129`.
- A read-only hosted query observed
  `uq_learning_retention_natural_key` with definition
  `UNIQUE (user_id, subject_id, topic_id, subtopic_id, level)` and RLS enabled.
- No write, secret, token or learner datum was used or recorded.
- Evidence: `docs/evidence/S101-hosted-supabase-migration.md`.

## Layer 3 — merge/promotion decision · DONE

- Both pushes to `main` were green on their exact SHAs. No partial or red check
  was merged by this layer.
- No readiness row is promoted; this sprint records gate proof only.

## Layer 4 — user-visible production deployment · OBSERVED

- Production deployments for both exact `main` SHAs are `READY` and aliased to
  `easytutor-ten.vercel.app`.
- HTTP `200` observed on `/` and `/login`.
- No browser performance, device or live-user proof is claimed.

## Layer 5 — content, RAG source material and external registration · NOT EXECUTED

No 100-card generation, DW/Goethe import or KINAP registration was performed.
These need provenance, licence and human-review inputs before they can become a
spec-driven product layer. Evidence: `docs/evidence/S101-owner-task-triage.md`.

## Layer 6 — worktree/branch cleanup

Cleanup is recorded in `docs/evidence/S101-worktree-cleanup.md` after the proof
branch is merged; the original worktree is never used as the execution target.

## Non-negotiables preserved

- Published tag `v1.17.0` was not moved or recreated.
- No test, threshold, matcher, budget or gate was weakened.
- No secret, live credential or learner datum was printed or committed.
- A stale doc/config claim is corrected in `STATUS.md`, `CHANGELOG.md` and
  `README.md` in the same change.
