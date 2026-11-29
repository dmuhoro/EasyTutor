// GT-18 / E16-T1 — integer capacity arithmetic with labelled fixture controls.
// These numbers are fixtures, not a claim about the real provider tier.
import { describe, expect, it } from 'vitest';
import { computeDemand, evaluateCapacity } from '../../scripts/ops/capacity_math.mjs';

describe('capacity model (fixture controls)', () => {
  it('GREEN fixture: 1 learner fits exactly inside the recorded 200,000/day', () => {
    const result = evaluateCapacity({
      learners: 1,
      callsPerUserDay: 200,
      outputTokensPerCall: 1000,
      dailyTokens: 200000,
    });
    expect(result).toEqual({ needed: 200000, available: 200000, shortfall: 0, pass: true });
  });

  it('RED fixture: 10 learners need 2,000,000/day against 200,000/day', () => {
    const result = evaluateCapacity({
      learners: 10,
      callsPerUserDay: 200,
      outputTokensPerCall: 1000,
      dailyTokens: 200000,
    });
    expect(result).toEqual({ needed: 2000000, available: 200000, shortfall: 1800000, pass: false });
  });

  it('uses integer multiplication with no rounding or float drift', () => {
    expect(computeDemand({ learners: 100, callsPerUserDay: 200, outputTokensPerCall: 1000 }))
      .toBe(20000000);
    expect(Number.isInteger(computeDemand({ learners: 3, callsPerUserDay: 7, outputTokensPerCall: 11 })))
      .toBe(true);
  });

  it('refuses zero, negative, fractional and non-finite inputs', () => {
    expect(() => computeDemand({ learners: 0, callsPerUserDay: 200, outputTokensPerCall: 1000 })).toThrow();
    expect(() => computeDemand({ learners: -1, callsPerUserDay: 200, outputTokensPerCall: 1000 })).toThrow();
    expect(() => computeDemand({ learners: 1.5, callsPerUserDay: 200, outputTokensPerCall: 1000 })).toThrow();
    expect(() => evaluateCapacity({
      learners: 1, callsPerUserDay: 200, outputTokensPerCall: 1000, dailyTokens: Number.NaN,
    })).toThrow();
  });
});
