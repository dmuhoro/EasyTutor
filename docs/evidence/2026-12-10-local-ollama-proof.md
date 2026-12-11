# 2026-12-10 — Local Ollama answer-generation proof (this machine)

## Purpose
Prove real local-Ollama answer generation on this machine (not a stub) and
record the evidence. This is the local-rail proof; hosted-model-call proof is
separate and only valid after a green shipped build with configured hosted rail.

## Environment (read-only observations)
- Host: local dev machine (Linux)
- Ollama endpoint: `http://127.0.0.1:11434` (responding, `/api/tags` HTTP 200)
- Models present (from `/api/tags`): `gemma2:2b`, `qwen3:4b`, `gpt-oss:20b-cloud`,
  `qwen-coder-8k:latest`, `qwen2.5-coder:3b`, `qwen2.5:1.5b`, `nomic-embed-text:latest`

## Request (real generation)
- Model: `gemma2:2b`
- Endpoint: `POST /api/generate` (stream:false)
- Prompt: "You are an automotive engineering tutor. In one short paragraph,
  explain what a brake master cylinder does. Keep it factual."
- Options: temperature=0.2, num_predict=180

## Result (observed)
- `model`: `gemma2:2b`
- `done`: `true`
- response length: 441 chars
- response (verbatim):
  > The brake master cylinder is a hydraulic component in a braking system that
  > converts the force applied to the brake pedal into a pressure that is
  > transmitted to the brake calipers.  It does this by storing hydraulic fluid
  > and using a piston to create pressure when the pedal is pressed. This
  > pressure is then distributed to the brake lines, ultimately enabling the
  > brake calipers to grip the brake rotors and slow down or stop the vehicle.

## Interpretation (honest)
- Confirms a real, local, on-device-model generation completed (non-empty,
  factual, model-reported done=true). This proves the local Ollama rail is live
  on this machine.
- This does NOT prove: hosted-model-call rail, in-app quiz generation wiring on
  a shipped build, or on-device Android app inference. Those are separate proofs
  (hosted call requires green shipped build + configured key; on-device app flow
  requires the connected device session).

## Secrets / safety
- No secrets printed or written. No DB writes. Read-only/local generation only.
