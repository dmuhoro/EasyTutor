import { describe, it, expect } from 'vitest';
import { SWE_SKILLS, SWE_PREREQ_EDGES } from '../../src/domain/swe/skillGraph';
import { hasCycle, allPrerequisites } from '../../src/domain/learning/prerequisites';

describe('swe skill graph', () => {
  it('is acyclic', () => expect(hasCycle([...SWE_SKILLS], SWE_PREREQ_EDGES)).toBe(false));
  it('algorithms has prereqs', () => expect(allPrerequisites('algorithms', SWE_PREREQ_EDGES).size).toBeGreaterThan(1));
});
