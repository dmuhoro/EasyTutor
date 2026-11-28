/**
 * Sprint 96 — real-path proof that the live quiz engine uses the Stitch accent.
 *
 * `components/QuizEngine.tsx` is rendered by the shipped quiz routes
 * (high_school, university, self_directed, practice-session, ai_literacy). Its
 * surface is the ink scheme; the downloaded Stitch dark-quiz spec uses
 * `#4edea3`, already declared as `brand-300` in tailwind.config.js and
 * `COLORS.brand[300]` in src/design/tokens.ts. These tests mount the real
 * component with one deterministic custom question and read the rendered tree.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: null }),
}));
vi.mock('../../store/roadmapStore', () => ({
  useRoadmapStore: () => ({ subjectId: 'hs-math', topicId: 'algebra' }),
}));
vi.mock('../../lib/quizProvider', () => ({
  getQuizBatch: vi.fn(async () => []),
  preloadNextBatch: vi.fn(async () => {}),
}));
vi.mock('../../lib/ai', () => ({ generateExplanation: vi.fn(async () => '') }));
vi.mock('../../lib/habits', () => ({ updateStreak: vi.fn(async () => {}) }));
vi.mock('../../lib/haptics', () => ({ impactAsync: vi.fn() }));
vi.mock('../../lib/progress', () => ({ recordProgress: vi.fn(async () => {}) }));
vi.mock('../../lib/xp', () => ({ awardXP: vi.fn(async () => {}) }));
vi.mock('../../lib/analytics', () => ({ track: vi.fn() }));
vi.mock('../../lib/performanceEngine', () => ({
  buildPerformanceSessionSummary: vi.fn(() => null),
  recordPerformanceSession: vi.fn(async () => {}),
}));
vi.mock('../../components/ui/ProgressRing', () => ({ ProgressRing: () => null }));
vi.mock('../../components/ui/GlassView', () => ({
  GlassView: ({ children }: { children?: React.ReactNode }) => children,
}));

import { QuizEngine } from '../../components/QuizEngine';

const questions = [{
  question: '2 + 2 = ?',
  options: ['3', '4', '5', '6'],
  correct: 1,
  explanation: 'Four.',
}];

async function renderQuiz() {
  let tree!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = TestRenderer.create(React.createElement(QuizEngine, {
      subjectName: 'Maths',
      topicName: 'Algebra',
      customQuestions: questions,
    }));
  });
  return tree;
}

describe('S96 live quiz engine — Stitch token accent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the Stitch teal accent and no off-palette blue on the real quiz surface', async () => {
    const tree = await renderQuiz();
    const json = JSON.stringify(tree.toJSON());

    // The progress fill and subject chip must come from the declared Stitch
    // token, not the legacy blue literal.
    expect(json).toContain('bg-brand-300');
    expect(json).toContain('text-brand-300');

    // Fail closed: the off-palette accent must not survive anywhere in the
    // rendered tree, including icon props and opacity/shadow variants.
    expect(json).not.toContain('legacy-blue-ribbon');
    expect(json).not.toContain('#4f7cff');

    tree.unmount();
  });

  it('keeps teal-fill labels and white-card icons WCAG-safe after answering', async () => {
    const tree = await renderQuiz();
    const option = tree.root.findAll(
      (n) => typeof n.props?.className === 'string'
        && n.props.className.includes('p-5 rounded-2xl'),
    )[0];
    expect(option).toBeDefined();

    await act(async () => {
      option.props.onPress();
      await Promise.resolve();
    });

    const json = JSON.stringify(tree.toJSON());
    // A teal fill must carry ink text; white on #4edea3 is about 1.7:1.
    expect(json).toContain('text-brand-900');
    const tealFills = tree.root.findAll(
      (n) => typeof n.props?.className === 'string'
        && /(^|\s)bg-brand-300(\s|$)/.test(n.props.className),
    );
    expect(tealFills.length).toBeGreaterThan(0);
    for (const fill of tealFills) {
      const whiteLabels = fill.findAll(
        (n) => typeof n.props?.className === 'string'
          && /(^|\s)text-white(\s|$)/.test(n.props.className),
      );
      expect(whiteLabels.length).toBe(0);
    }

    // The explanation sits on a white Card, so its icon must use the deep
    // Stitch teal (#00614f), not the bright dark-surface accent.
    const infoIcon = tree.root.findAll((n) => n.props?.name === 'information-circle')[0];
    expect(infoIcon).toBeDefined();
    expect(infoIcon.props.color).toBe('#00614f');

    tree.unmount();
  });
});
