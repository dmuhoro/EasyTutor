import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TEST_USER_ID } from '../utils/mockSupabase';
import { PipelineExecutor } from '../../src/intelligence/pipelines/pipelineExecutor';
import { createRuntimeContext } from '../../src/intelligence/runtime/runtimeContext';
import { readAnswerableQuizQuestionOutput } from '../../lib/pipelineOutputs';
import type {
  HybridInferenceRouter,
  LLMRequest,
  LLMResponse,
} from '../../src/intelligence/routing/hybridInferenceRouter';
import type { RuntimeContext } from '../../src/intelligence/runtime/runtimeContext';

/**
 * B7 — synthetic fallback removal.
 *
 * The executor must never hand back a fabricated question or lesson when the
 * provider returns empty or unparseable text. These are the red-before-green
 * controls named in docs/implementation/B7-synthetic-fallback-removal.md §7.
 *
 * Retrieval and the AI network edge are the only stubbed boundaries; the
 * pipeline's grounding decision under test stays real.
 */
const retrieval = vi.hoisted(() => ({
  chunks: [] as Array<{ content: string; similarity: number; metadata: Record<string, unknown> }>,
}));

vi.mock('../../lib/retrieval', () => ({
  retrieveRelevantChunks: async () => retrieval.chunks,
}));

const stubRouter = (text: string): HybridInferenceRouter => ({
  decide: () => ({ route: 'local' as const, reason: 'deterministic-test-router' }),
  execute: async (_request: LLMRequest, _context: RuntimeContext): Promise<LLMResponse> => ({
    text,
    route: 'local',
    confidence: 0.9,
    tokenUsage: { prompt: 20, completion: 20 },
  }),
}) as unknown as HybridInferenceRouter;

const makeContext = () => createRuntimeContext({
  user_id: TEST_USER_ID,
  portal_type: 'high_school',
  subject_id: 'HS-MATH',
  topic_id: 'ALG-001',
  learning_goal: 'master linear equations',
  mastery_state: { score: 60, attempts: 1, weak_points: [] },
  cache_policy: { mode: 'bypass', ttlSeconds: 0 },
});

const BROKEN_TEXT = 'this is not a question, just noise';

describe('PipelineExecutor fails closed (B7)', () => {
  beforeEach(() => {
    retrieval.chunks = [
      { content: 'Linear equations are equations of the form y = mx + b.', similarity: 0.95, metadata: {} },
    ];
  });

  it('quiz_question_generation with retrieved chunks and unparseable AI text never fabricates a question', async () => {
    const executor = new PipelineExecutor(stubRouter(BROKEN_TEXT));
    const result = await executor.execute({ kind: 'quiz_question_generation', context: makeContext() });
    const output = result.output as {
      question: string;
      options: string[];
      correct: number;
      notCovered?: boolean;
      explanation: string;
    };

    expect(output.notCovered).toBe(true);
    expect(output.options).toEqual([]);
    expect(output.correct).toBe(-1);
    expect(output.question).not.toContain('Practice check');
    expect(output.explanation.length).toBeGreaterThan(0);
  });

  it('quiz_generation with empty AI text returns no questions, never a synthetic one', async () => {
    const executor = new PipelineExecutor(stubRouter(''));
    const result = await executor.execute({ kind: 'quiz_generation', context: makeContext() });
    const output = result.output as {
      questions?: Array<{ question: string }>;
      notCovered?: boolean;
    };

    expect(output.questions).toEqual([]);
    expect(output.notCovered).toBe(true);
    expect(JSON.stringify(output.questions)).not.toContain('primary concept related to');
  });

  it('any lesson-generation kind with empty AI text never returns fabricated prose', async () => {
    const executor = new PipelineExecutor(stubRouter(''));
    const result = await executor.execute({ kind: 'lesson_generation', context: makeContext() });
    const output = result.output as { text: string };

    expect(output.text).toBe('');
    expect(output.text).not.toMatch(/Offline .* prepared for/);
  });

  it('prefetch promotion rejects an honest not-covered payload', () => {
    const notCoveredPayload = {
      question: 'This topic is not covered in your ingested notes yet.',
      options: [],
      correct: -1,
      explanation: 'No notes matched "ALG-001".',
      notCovered: true,
    };

    expect(readAnswerableQuizQuestionOutput(notCoveredPayload)).toBeNull();
    expect(readAnswerableQuizQuestionOutput({ ...notCoveredPayload, notCovered: false })).toBeNull();
  });

  it('prefetch promotion still accepts a genuinely grounded question', () => {
    const grounded = {
      question: 'What form does a linear equation take?',
      options: ['y = mx + b', 'x = y + z', 'a/b = c', 'None of the above'],
      correct: 0,
      explanation: 'Slope-intercept form.',
      notCovered: false,
    };

    expect(readAnswerableQuizQuestionOutput(grounded)).not.toBeNull();
  });
});
