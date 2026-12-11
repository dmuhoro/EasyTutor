# Sprint 125 — Repair failing source-boundary gates

## Status

Approved as a release prerequisite after the published `v1.21.0` CI run
failed on the raw-hex gate and the current source-boundary gate needed a
stable classification for editor-only `.cursor` configuration.

## Scope

- Exclude only the vendored Mozilla PDF.js worker at
  `public/pdf.worker.min.mjs` from the raw-hex source rule; do not broaden the
  allowlist or weaken matching for authored files.
- Keep `.cursor` classified as editor configuration, not shipped source.
- Add regression coverage proving the vendored worker is excluded while an
  authored source file with a raw hex literal still fails the gate.
- Give subprocess-based boundary regression tests a bounded timeout that
  accommodates full-tree scans under concurrent CI load.

## Acceptance

- The raw-hex gate passes against the current tree.
- A controlled authored-source hex fixture makes the same gate fail.
- The architecture root gate recognizes `.cursor` without allowing unknown
  roots.
- Record the exact gate outcomes in `docs/evidence/`.
