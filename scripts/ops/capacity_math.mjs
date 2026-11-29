/**
 * Pure integer capacity arithmetic. No floats, no network, no hidden defaults.
 * Kept separate from the CLI so fail-closed behaviour can be proven with
 * labelled fixtures without adding a bypass flag to the real command.
 */

function positiveInteger(value, name) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer (got ${value})`);
  }
  return value;
}

/** Demand in output tokens/day for a given pilot size. */
export function computeDemand({ learners, callsPerUserDay, outputTokensPerCall }) {
  const l = positiveInteger(learners, 'learners');
  const c = positiveInteger(callsPerUserDay, 'callsPerUserDay');
  const t = positiveInteger(outputTokensPerCall, 'outputTokensPerCall');
  const needed = l * c * t;
  if (!Number.isSafeInteger(needed)) {
    throw new Error('capacity arithmetic exceeded the safe integer range');
  }
  return needed;
}

/** Compare demand to a recorded daily allowance; never silently degrade. */
export function evaluateCapacity(params) {
  const available = positiveInteger(params.dailyTokens, 'dailyTokens');
  const needed = computeDemand(params);
  return {
    needed,
    available,
    shortfall: needed > available ? needed - available : 0,
    pass: needed <= available,
  };
}
