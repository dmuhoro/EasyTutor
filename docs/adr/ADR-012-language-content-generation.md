# ADR 012: Pinned-parameter German content generation (staged, human-review gated)

**Status:** Accepted for engineering scope 2026-11-30. **No content is promoted by this ADR.**
**Owner gate:** Daniel is the named human reviewer. Promotion and any version/tag/release
require a separate, explicit owner instruction.

## Context

ADR-011 §2 permits only `DRAFT` or `COMMUNITY` provenance until human-reviewed provenance
exists. The shipped pack `src/domain/language/packs/de-a1-b1-workshop.json` has 12
self-authored `COMMUNITY` cards. `docs/evidence/S101-owner-task-triage.md` records that a
100+ card expansion needs a spec layer, pinned generator/version, deterministic IDs,
adversarial validation, accuracy/human review and a separate version/tag/release. An
unreviewed model dump cannot be called official or treated as reviewed community content.

A local Ollama runtime is available. A bare text prompt did not reliably return the requested
shape from `gemma2:2b`; schema-constrained JSON output with a pinned seed did. Reliability of
the *shape* is a generator concern; accuracy of the *content* is a human-review concern and
is not claimed by this ADR.

## Decision

1. **Generation parameters are pinned; model text is not reproducible.** Two runs with the
   same pinned settings changed 13 of 120 challenges. Observed behaviour therefore does not
   support a content-determinism claim. `scripts/content/generate-language-cards.mjs` calls
   the local Ollama `/api/generate` endpoint with pinned model `gemma2:2b`, digest
   `8ccf136fdd5298f3ffe2d69862750ea7fb56555fa4d5b18c04e3fa4d82ee09d7`, `temperature: 0`,
   fixed `seed`, and an explicit JSON schema. What *is* deterministic is the checked-in seed,
   the derived IDs, the validation and the `--verify` check of the committed snapshot. A
   malformed or short batch aborts generation; no partial pack is written. The committed
   candidate is a review snapshot pinned by timestamp and parameters, not generated truth.
2. **IDs are derived, never counted by the model.** Challenge IDs are
   `degen-{cefr-lowercase}-{zero-padded ordinal}` and lexeme IDs are
   `lex-degen-{slugified concept}` from the checked-in seed. Uniqueness is proved by the
   authoritative schema, not by prompt instructions.
3. **Authoritative validation uses the shipped schema.** `tests/domain/language/generatedCandidate.test.ts`
   parses the staged candidate with `LanguagePackSchema` from `src/domain/language/schema.ts`
   and adds adversarial controls (duplicate ID, `OFFICIAL` status, missing provenance and a
   single-token target), plus a staged-not-shipped source check. The generator never imports a
   browser runtime module.
4. **The candidate is staged, not shipped.** The generated pack lives under `docs/evidence/`.
   `src/domain/language/runtime.ts` continues to import only `de-a1-b1-workshop.json`. Adding a
   file under `docs/evidence/` cannot change the drill, the login chunk or any readiness row.
5. **Provenance is honest.** `source_status` stays `COMMUNITY`. The provenance string records
   model name, digest, seed, temperature, generation date and the word `UNREVIEWED`. No DW,
   Goethe, telc or KICD material is copied or implied.
6. **Promotion is a separate owner-gated layer.** Daniel reviews accuracy and human-review
   sign-off is recorded in evidence. Only then may a follow-up spec wire the pack into the
   runtime, update the suite ratchet and readiness register, and — on the owner's exact
   instruction — bump the version and publish a new tag/release. This ADR does none of that.

## Consequences

- This layer adds tests, so the exact suite ratchet in `AGENTS.md` and `.github/workflows/ci.yml`
  must move in the same change. No threshold is lowered; counts are measured, not guessed.
- No governed write, new table, RLS change, AI-rail bypass or device path is introduced.
- `STATUS.md`, `CHANGELOG.md`, `README.md`, the sprint record and a new evidence file record
  the staged candidate and the still-open review/release gates in the same change.
- If the human review rejects the candidate, the generator plus seed remain useful; the
  candidate file is replaced, never silently promoted.
