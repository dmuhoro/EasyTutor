/**
 * Pure, fail-closed helpers for the Lighthouse gates. Kept separate from the
 * CLI so the median and floor-provenance rules can be tested with labelled
 * fixtures without adding a bypass flag to the real gate.
 */

/** Median of exactly three measured scores. Rejects anything less. */
export function medianOfThree(values) {
  if (!Array.isArray(values) || values.length !== 3) {
    throw new Error('median requires exactly 3 runs');
  }
  for (const value of values) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) {
      throw new Error('each run must be a finite score between 0 and 100');
    }
  }
  return [...values].sort((a, b) => a - b)[1];
}

/**
 * Resolve the floor for a preset from the versioned config text. A malformed
 * config, unknown preset, out-of-range floor or missing mobile median rule is
 * rejected — never silently defaulted to a passing value.
 */
export function resolveFloor(configText, preset) {
  if (preset !== 'desktop' && preset !== 'mobile') {
    throw new Error(`unknown preset: ${preset}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(configText);
  } catch {
    throw new Error('malformed Lighthouse floor config');
  }
  if (parsed?.schemaVersion !== 1) {
    throw new Error('unsupported Lighthouse floor config schema');
  }
  const entry = parsed[preset];
  if (!entry || typeof entry !== 'object') {
    throw new Error(`no floor configured for preset ${preset}`);
  }
  if (!Number.isInteger(entry.floor) || entry.floor < 0 || entry.floor > 100) {
    throw new Error(`invalid floor for preset ${preset}: ${entry.floor}`);
  }
  if (typeof entry.source !== 'string' || entry.source.trim() === '') {
    throw new Error(`missing floor provenance for preset ${preset}`);
  }
  if (preset === 'mobile' && entry.requiresMedianOf3 !== true) {
    throw new Error('mobile floor requires median-of-3 provenance');
  }
  return entry.floor;
}
