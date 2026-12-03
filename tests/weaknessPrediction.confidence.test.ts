import { describe, expect, it } from 'vitest';
import {
  calculatePredictionConfidence,
  calculateRiskScore,
} from '../lib/weaknessPredictionEngine';

describe('weakness prediction confidence', () => {
  it('claims no confidence when no evidence source is available', () => {
    expect(
      calculatePredictionConfidence({
        masterySamples: 0,
        performanceSamples: 0,
        retentionSamples: 0,
        hasTrendSnapshot: false,
      }),
    ).toBe(0);
  });

  it('scales with the share of independent evidence sources available', () => {
    expect(
      calculatePredictionConfidence({
        masterySamples: 2,
        performanceSamples: 0,
        retentionSamples: 0,
        hasTrendSnapshot: false,
      }),
    ).toBe(25);

    expect(
      calculatePredictionConfidence({
        masterySamples: 2,
        performanceSamples: 2,
        retentionSamples: 1,
        hasTrendSnapshot: true,
      }),
    ).toBe(100);
  });

  it('does not return the retired fixed placeholder value for partial evidence', () => {
    const partial = calculatePredictionConfidence({
      masterySamples: 1,
      performanceSamples: 1,
      retentionSamples: 0,
      hasTrendSnapshot: false,
    });

    expect(partial).toBe(25);
    expect(partial).not.toBe(90);
  });

  it('keeps risk scoring independent of confidence', () => {
    expect(
      calculateRiskScore({
        masteryDecline: false,
        confidenceDecline: false,
        retentionFailure: false,
        stagnation: false,
      }),
    ).toBe(0);
  });
});
