import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { selectProvider } from '../../lib/ai/providerSelection';
import { resetLocalModelReachability } from '../../lib/ai/endpointPolicy';
import { useSettingsStore } from '../../store/settingsStore';

const originalSettings = {
  aiMode: useSettingsStore.getState().aiMode,
  ollamaUrl: useSettingsStore.getState().ollamaUrl,
  ollamaChatModel: useSettingsStore.getState().ollamaChatModel,
};

describe('provenance gate — private content is local-only', () => {
  it('never selects the hosted proxy for private content, even when hosted is ready', () => {
    const selection = selectProvider({
      online: true,
      hostedReady: true,
      localEnabled: false,
      localReachable: false,
      contentSensitivity: 'private',
    });

    expect(selection).toEqual({
      provider: 'offline',
      reason: 'offline-private-content-no-local',
    });
  });

  it('selects the local rail for private content when it is usable', () => {
    const selection = selectProvider({
      online: true,
      hostedReady: true,
      localEnabled: true,
      localReachable: true,
      contentSensitivity: 'private',
    });

    expect(selection).toEqual({
      provider: 'local_ollama',
      reason: 'local-only-private-content',
    });
  });

  it('still prefers hosted for public content when hosted is ready', () => {
    const selection = selectProvider({
      online: true,
      hostedReady: true,
      localEnabled: true,
      localReachable: true,
      contentSensitivity: 'public',
    });

    expect(selection).toEqual({ provider: 'hosted_proxy', reason: 'hosted-proxy-ready' });
  });
});

describe('askTutor — private requests cannot reach the network', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    resetLocalModelReachability();
    useSettingsStore.setState({ aiMode: 'hosted', ollamaUrl: '' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resetLocalModelReachability();
    useSettingsStore.setState(originalSettings);
  });

  it('refuses instead of sending private content to the hosted proxy', async () => {
    const { askTutor } = await import('../../lib/api');
    const fetchMock = vi.mocked(fetch);

    const result = await askTutor(
      'You are a tutor.',
      [{ role: 'user', content: 'Explain my imported engine notes.' }],
      'reasoning',
      { contentSensitivity: 'private' },
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.provider).toBe('offline');
    expect(result.selectedProvider).toBe('offline');
    expect(result.error).toMatch(/private|local model/i);
  });
});

describe('aiQuiz grounding — citations and provenance', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('marks a grounded batch private and appends real citations', async () => {
    const askTutor = vi.fn(async (
      _systemPrompt: string,
      _messages: Array<{ role: string; content: string }>,
      _modelRole?: string,
      _opts?: { contentSensitivity?: string },
    ) => ({
      success: true,
      data: JSON.stringify([
        {
          question: 'Which component regulates coolant flow?',
          options: ['Thermostat', 'Radiator', 'Pump', 'Fan'],
          correctIndex: 0,
          explanation: 'The thermostat opens as the engine warms.',
        },
      ]),
    }));

    vi.doMock('../../lib/api', () => ({ askTutor }));

    const { generateAIQuizBatch } = await import('../../lib/aiQuiz');
    const chunks = [
      {
        content: 'The thermostat regulates coolant flow as the engine warms.',
        similarity: 0.9,
        metadata: { source: 'Engine Notes', chapter_no: 2, page: 14 },
      },
    ];

    const [question] = await generateAIQuizBatch({
      topicTitle: 'Cooling Systems',
      difficulty: 'medium',
      subjectId: 'UNI-AUTO-ENGINE',
      count: 1,
      grounding: { chunks },
    });

    expect(question).toBeDefined();
    expect(question.explanation).toContain('Sources: [Engine Notes Ch2 p.14]');

    expect(askTutor).toHaveBeenCalledTimes(1);
    const [, messages, , opts] = askTutor.mock.calls[0];
    expect(opts).toEqual({ contentSensitivity: 'private' });
    expect((messages as Array<{ content: string }>)[0].content).toContain(
      'The thermostat regulates coolant flow',
    );
    expect((messages as Array<{ content: string }>)[0].content).toContain(
      '[Segment 1] [Engine Notes Ch2 p.14]',
    );
  });

  it('keeps an ungrounded request public so the hosted rail stays eligible', async () => {
    const askTutor = vi.fn(async (
      _systemPrompt: string,
      _messages: Array<{ role: string; content: string }>,
      _modelRole?: string,
      _opts?: { contentSensitivity?: string },
    ) => ({
      success: true,
      data: '[]',
    }));

    vi.doMock('../../lib/api', () => ({ askTutor }));

    const { generateAIQuizBatch } = await import('../../lib/aiQuiz');

    await generateAIQuizBatch({
      topicTitle: 'Algebra',
      difficulty: 'easy',
      subjectId: 'hs-math',
      count: 1,
    });

    const [, , , opts] = askTutor.mock.calls[0];
    expect(opts).toEqual({ contentSensitivity: 'public' });
  });
});
