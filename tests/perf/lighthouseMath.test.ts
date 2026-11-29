// GT-24 / D12 — fail-closed Lighthouse floor and median-of-3 helpers.
// Fixtures below are deliberately labelled as fixtures: they are control
// inputs, not measured EasyTutor scores and not a claim that the app is green.
import { describe, expect, it } from 'vitest';
import { medianOfThree, resolveFloor } from '../../scripts/perf/lighthouse_math.mjs';

const CONFIG = JSON.stringify({
  schemaVersion: 1,
  desktop: { floor: 80, source: 'docs/evidence/2026-11-23-lighthouse-80.md', requiresMedianOf3: false },
  mobile: { floor: 60, source: 'docs/evidence/daniel-D12.md', requiresMedianOf3: true },
});

describe('Lighthouse median-of-3 (fixture controls)', () => {
  it('GREEN fixture [60, 61, 62] yields 61 and passes the D12 floor of 60', () => {
    expect(medianOfThree([60, 61, 62])).toBe(61);
    expect(61 >= 60).toBe(true);
  });

  it('sorts before taking the middle run', () => {
    expect(medianOfThree([62, 60, 61])).toBe(61);
  });

  it('RED fixture [58, 59, 60] yields 59 and fails the floor of 60', () => {
    const median = medianOfThree([58, 59, 60]);
    expect(median).toBe(59);
    expect(median >= 60).toBe(false);
  });

  it('rejects fewer than three runs, non-finite scores and out-of-range scores', () => {
    expect(() => medianOfThree([60, 60])).toThrow();
    expect(() => medianOfThree([60, Number.NaN, 60])).toThrow();
    expect(() => medianOfThree([60, 60, 101])).toThrow();
  });
});

describe('Lighthouse floor provenance (fixture controls)', () => {
  it('resolves desktop 80 and mobile 60 from the versioned config', () => {
    expect(resolveFloor(CONFIG, 'desktop')).toBe(80);
    expect(resolveFloor(CONFIG, 'mobile')).toBe(60);
  });

  it('rejects an unknown preset, malformed JSON and a wrong schema', () => {
    expect(() => resolveFloor(CONFIG, 'tablet' as 'mobile')).toThrow();
    expect(() => resolveFloor('{', 'mobile')).toThrow();
    expect(() => resolveFloor(JSON.stringify({ schemaVersion: 2 }), 'mobile')).toThrow();
  });

  it('rejects a mobile floor without median-of-3 provenance', () => {
    const bad = JSON.stringify({
      schemaVersion: 1,
      mobile: { floor: 60, source: 'docs/evidence/daniel-D12.md', requiresMedianOf3: false },
    });
    expect(() => resolveFloor(bad, 'mobile')).toThrow();
  });
});
