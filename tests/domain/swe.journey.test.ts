import { describe, it, expect } from 'vitest';
import { runSweJourney } from '../../src/domain/swe/learningJourney';

describe('swe journey', () => {
  const now = new Date('2026-11-02T00:00:00Z');
  it('recommends a prerequisite when the algorithms diagnostic is wrong', () => {
    const j = runSweJourney('algorithms', [{ itemId: 'swe-algo-1', answer: 'O(n)', hints: 0, independent: false }], [], now);
    expect(j.recommendation.action).toBe('learn-prerequisite');
    expect(j.missingPrereqs.length).toBeGreaterThan(0);
    expect(j.gaps).toContain('algorithms');
  });
  it('starts guided learning when prereqs are demonstrated but no practice evidence', () => {
    const j = runSweJourney('programming_basics', [{ itemId: 'swe-prog-1', answer: 'let', hints: 0, independent: true }], [], now);
    expect(j.strengths).toContain('programming_basics');
    expect(j.recommendation.action).toBe('guided-learning');
  });
  it('is deterministic for the same inputs and clock', () => {
    const a = runSweJourney('data_structures', [], [], now);
    const b = runSweJourney('data_structures', [], [], now);
    expect(a).toEqual(b);
  });
});
