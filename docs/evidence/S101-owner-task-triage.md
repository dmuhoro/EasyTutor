# Sprint 101 — owner-gated expansion triage

**Date:** 2026-11-29 · **Purpose:** close the suggested expansion items without
turning an owner/legal dependency into a false engineering claim.

| Suggested item | Decision | Reason | Required next input |
|---|---|---|---|
| Generate 100+ German cards with a local model | **NOT EXECUTED** in this release | New teaching content changes what the product offers. It needs a spec layer, pinned generator/version, deterministic IDs, adversarial validation, accuracy/human review, and a separate version/tag/release. An unreviewed model dump cannot be labelled official or treated as reviewed community content. | Owner-approved content spec and review owner. |
| Import DW `Nicos Weg` or Goethe A1–B1 material | **REJECTED as proposed** | Third-party copyrighted/official material cannot be copied into the repository or marketed as official without a licence basis and provenance. ADR-011 permits only `DRAFT`/`COMMUNITY` provenance until human-reviewed provenance exists. | Written licence/rights basis and source-status decision. |
| Register with KINAP | **NOT EXECUTED** | External account/personal action, not an engineering write path; no credentials or personal details were supplied. | Owner action outside this repository. |
| Hosted AI live explanation call | **BLOCKED** | Requires an authenticated live rail/session and owner setup. The shipped path is opt-in and fails closed to the pack grammar note. | Owner/setup proof rail. |
| Native reminders | **BLOCKED (device + owner)** | No notification package, permission prompt, schedule or delivery receipt is shipped; no device proof exists. See `docs/evidence/S101-L5-reminders-blocked.md`. | Device walk and approved reminder copy/cadence/opt-out spec. |

No data was downloaded, generated, imported or committed for these items. The
shipped pack remains `COMMUNITY` workshop content and is not promoted to
`OFFICIAL`.
