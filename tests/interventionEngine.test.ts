import { describe, expect, it } from 'vitest';
import {
  estimateLearningImpact,
  generateInterventions,
  type Intervention,
} from '../lib/interventionEngine';
import type { WeaknessPrediction } from '../lib/weaknessPredictionEngine';

const criticalWeakness: WeaknessPrediction = {
  topicId: 'topic-1',
  subjectId: 'subject-1',
  riskScore: 100,
  severity: 'CRITICAL',
  confidence: 50,
  reason: 'Detected mastery decline',
  intervention: 'Schedule intensive review session.',
};

describe('intervention planning weights', () => {
  it('bounds the planning weight so it is never presented as an unbounded mastery claim', () => {
    const [intervention] = generateInterventions({
      mastery: [],
      performance: [],
      retention: [],
      trend: null,
      weakness: [criticalWeakness],
    });

    expect(intervention.priorityScore).toBe(100);
    expect(intervention.estimatedImprovement).toBe(40);
    expect(intervention.estimatedImprovement).toBeLessThanOrEqual(40);
  });

  it('clamps the priority impact score to 0-100', () => {
    const intervention: Intervention = {
      topicId: 'topic-1',
      subjectId: 'subject-1',
      type: 'targeted_remediation',
      priorityScore: 100,
      plan: 'Plan',
      expectedOutcome: 'Improved mastery and reduced risk',
      estimatedImprovement: 40,
      rationale: 'Detected mastery decline',
    };

    expect(estimateLearningImpact(intervention)).toBe(100);
  });
});
