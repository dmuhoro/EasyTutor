# Sprint 101 — Layer A: staged German content generation (not promoted)

**Date:** 2026-11-30 · **Authority:** owner explicitly selected A and authorised sequential B→D ·
**Spec:** `docs/adr/ADR-012-language-content-generation.md`.

## Gate check before execution

Layer A's triage entry requires a spec, pinned generator/version, deterministic IDs,
adversarial validation, accuracy/human review and a separate version/tag/release. The first
four are engineering concerns and are implemented here. The last two are owner gates and
are **not** claimed as done:

- Daniel is the named human reviewer; no review sign-off has been recorded.
- No version bump, tag or release was performed; `v1.18.0` remains the published release.

The word “deterministic” applies to the checked-in seed, derived IDs, validation and
`--verify` checks. It does **not** apply to model text; see the reproducibility finding below.

## Blocker evidence for the other gates (observed, not assumed)

| Layer | Observed evidence | State |
|---|---|---|
| B — RAG import | No file under `docs/` matched `license`, `licence`, `rights cleared` or `permission to redistribute` (ripgrep, case-insensitive). | BLOCKED on licence-cleared source documents. |
| C — Native reminders | `adb devices` listed no attached device; `eas device:list` reported `No Apple teams found for account dmuhoro`. | BLOCKED on device and permission/scheduling walkthrough. |
| D — Hosted AI live proof | `.env.local` variable *names only*: `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SUPABASE_URL`, `STITCH_API_KEY`, `VERCEL_OIDC_TOKEN`. No AI provider key name is present. Values were never printed. | BLOCKED on authenticated live rail/session. |

No B/C/D code was written and no simulated proof was created.

## Real boundary and implementation

- Seed: `scripts/content/german-card-seed.json` — 120 self-authored English concepts,
  40 each at A1/A2/B1, with CEFR level and topic tag.
- Generator: `scripts/content/generate-language-cards.mjs` — calls local Ollama
  `/api/generate` with pinned `gemma2:2b` digest
  `8ccf136fdd5298f3ffe2d69862750ea7fb56555fa4d5b18c04e3fa4d82ee09d7`, `temperature: 0`,
  base seed `7000`, bounded fallback seed `17000`, and a strict JSON schema requiring
  exactly one `de`/`note` object per seed item. Batch size 5; 24 batches.
- The generator never imports a browser runtime module and never writes into
  `src/domain/language/packs/`. Output is `docs/evidence/S101-A-german-candidate.json`
  with `source_status: "COMMUNITY"` and `UNREVIEWED` in provenance.
- IDs are derived from the seed ordinal (`degen-a1-001` … `degen-b1-120`), not from the model.
- `node scripts/content/generate-language-cards.mjs --verify` checks the committed snapshot
  (count, unique IDs, `COMMUNITY`, `UNREVIEWED`, pinned digest) without any model call.

## Fail-closed behaviour observed

- First run: all 24 batches returned valid JSON, but ordinal 29 (“Be careful.”) produced a
  single-token German answer (`Vorsicht.`). The generator rejected it, used the documented
  fallback seed, rejected again, and exited 1 **without writing a file**.
- The seed concept was changed to “Be careful with the tool.” — a multi-word source — rather
  than lowering the two-token minimum. No test, matcher or threshold was weakened.
- Second run: 24/24 batches accepted, 120 unique challenges written. No fallback was used.
- Reproducibility probe: a second generation with the same pinned model digest, temperature
  and seeds changed **13 of 120** challenges (ordinal 27 `anziehen`→`tragen`, ordinal 29
  `Werkzeugs`→`Werkzeuge`). No byte-for-byte content determinism is claimed. The generator
  provenance now states `MODEL OUTPUT IS NOT BYTE-REPRODUCIBLE`.
- A final generation was run and verified: `2026-11-30T16:30:43.365Z`, 24/24 batches, 120
  unique challenges, no fallback. `--verify` returned
  `verified staged candidate: 120 challenges, COMMUNITY/UNREVIEWED, digest pinned`.

## Authoritative proof (real path)

- `tests/domain/language/generatedCandidate.test.ts` parses the staged file with the shipped
  `LanguagePackSchema`, asserts 120 cards (40 per level), unique deterministic IDs, `COMMUNITY`
  status, `UNREVIEWED` provenance, the pinned digest and the explicit non-reproducibility
  notice, and proves `runtime.ts` still imports only `de-a1-b1-workshop.json`.
- Adversarial red controls: duplicate ID, `OFFICIAL` status, missing provenance and a
  single-token target are each rejected.
- Negative control: with the candidate file moved aside, the test exited 1 (6 failures,
  `ENOENT`); after restoring it, 7/7 passed. The gate is not decorative.
- Commands: `node scripts/content/generate-language-cards.mjs`,
  `node scripts/content/generate-language-cards.mjs --verify`, then
  `npx vitest run -c vitest.config.js tests/domain/language/generatedCandidate.test.ts`.

## Why this is staged, not shipped

Generated grammar is not review-grade. In the committed snapshot ordinal 29 is
`Vorsicht mit der Werkzeuge` (should use `dem Werkzeug`), and its `grammarNote` is only a
restatement of the English seed concept rather than a usable grammar explanation. This is
precisely the accuracy risk ADR-012 gates. The candidate is evidence for review, not
learner-facing content; the drill still serves the original 12-card pack.

## SAFE NOW / BLOCKED / NOT CLAIMED

- **SAFE NOW:** spec, pinned parameters, deterministic seed/IDs/validation, staged
  120-card candidate, `--verify` snapshot check, and a red/blue-proven authoritative
  validation gate. Suite ratchet moved 129/690 → 130/697 by measurement in `AGENTS.md`,
  `CI` and `README.md`.
- **BLOCKED:** Daniel's accuracy review and sign-off; a separate version/tag/release instruction;
  B (licence-cleared documents); C (device + approved copy/cadence/opt-out); D (authenticated
  live rail/session); KINAP registration (owner/account action).
- **NOT CLAIMED:** byte-reproducible model output, official or reviewed content, live drill
  expansion, fluency, exam success, visa eligibility, native reminders, RAG import, hosted AI
  live proof, or any secret value.
