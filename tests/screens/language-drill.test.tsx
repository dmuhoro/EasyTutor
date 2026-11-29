import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RetentionProfile } from '../../lib/spacedRepetitionEngine';

const USER = 'german-user-1';

const fx = vi.hoisted(() => ({
  push: vi.fn((..._args: unknown[]) => undefined),
  speak: vi.fn((_text: string, _options?: { language?: string; onUnavailable?: () => void }) => true),
  stop: vi.fn((..._args: unknown[]) => undefined),
  load: vi.fn((..._args: unknown[]) => Promise.resolve({} as unknown)),
  submit: vi.fn((..._args: unknown[]) => Promise.resolve({} as unknown)),
  flush: vi.fn((..._args: unknown[]) => Promise.resolve({} as unknown)),
  explain: vi.fn((..._args: unknown[]) => Promise.resolve({} as unknown)),
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: fx.push, replace: vi.fn(), back: vi.fn() }),
}));

vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'german-user-1' } }),
}));

vi.mock('../../lib/germanReview', () => ({
  loadGermanDailyState: (...args: unknown[]) => fx.load(...args),
  submitGermanReview: (...args: unknown[]) => fx.submit(...args),
  flushGermanReviewQueue: (...args: unknown[]) => fx.flush(...args),
}));

vi.mock('../../lib/tts', () => ({
  speakText: (
    text: string,
    options?: { language?: string; onUnavailable?: () => void },
  ) => fx.speak(text, options),
  stopSpeaking: (...args: unknown[]) => fx.stop(...args),
}));

vi.mock('../../lib/germanExplanation', () => ({
  requestGermanExplanation: (...args: unknown[]) => fx.explain(...args),
}));

import { LanguageDrillScreen } from '../../screens/language/LanguageDrillScreen';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NOW = new Date('2026-11-29T10:00:00.000Z').toISOString();

const profile: RetentionProfile = {
  id: 'profile-guten-tag',
  level: 'subtopic',
  subjectId: 'sd-german',
  topicId: 'sd-german:a1-survival',
  subtopicId: 'lex-guten-tag',
  lastReviewedAt: NOW,
  reviewCount: 0,
  retentionScore: 100,
  forgettingRisk: 0,
  nextReviewDate: NOW,
  reviewStage: 1,
};

let tree: TestRenderer.ReactTestRenderer | undefined;

function flatten(value: unknown): string {
  if (value == null || typeof value === 'boolean') return '';
  if (Array.isArray(value)) return value.map(flatten).join('');
  if (typeof value === 'object') return '';
  return String(value);
}

function label(node: TestRenderer.ReactTestInstance): string {
  return node.findAll((child) => child.type === Text)
    .map((child) => flatten(child.props.children))
    .join(' ')
    .trim();
}

function buttons(): TestRenderer.ReactTestInstance[] {
  return tree!.root.findAll((node) => node.props?.accessibilityRole === 'button');
}

function button(text: string): TestRenderer.ReactTestInstance {
  const found = buttons().find((node) => label(node) === text);
  if (!found) throw new Error(`Button not found: ${text}`);
  return found;
}

function screenText(): string {
  return JSON.stringify(tree!.toJSON());
}

async function mount(): Promise<void> {
  await act(async () => {
    tree = TestRenderer.create(<LanguageDrillScreen />);
  });
}

beforeEach(() => {
  fx.push.mockReset();
  fx.speak.mockReset();
  fx.speak.mockReturnValue(true);
  fx.stop.mockReset();
  fx.load.mockReset();
  fx.submit.mockReset();
  fx.flush.mockReset();
  fx.explain.mockReset();
  fx.explain.mockResolvedValue({
    text: 'Grounded explanation.',
    source: 'ai_hosted',
    provider: 'hosted_proxy',
    success: true,
  });
  fx.load.mockResolvedValue({
    profiles: [profile],
    due: [profile],
    streak: { lastActiveDate: null, currentStreak: 0, streakDays: 0 },
    queuedWrites: 0,
    seededCount: 12,
  });
  fx.submit.mockResolvedValue({
    profile: { ...profile, reviewStage: 2 },
    streak: { lastActiveDate: '2026-11-29', currentStreak: 1, streakDays: 1 },
    queuedWrites: 0,
  });
  fx.flush.mockResolvedValue({ flushed: 1, pending: 0, failures: [] });
});

describe('Language drill — real lazy screen on the German review path', () => {
  it('loads due lexemes and labels the community pack without an official claim', async () => {
    await mount();
    expect(fx.load).toHaveBeenCalledWith(USER);
    expect(screenText()).toContain("Today's German");
    expect(screenText()).toContain('Community pack — not official');
    expect(screenText()).toContain('Assemble: Good day.');
  });

  it('requests de-DE speech with an explicit text fallback', async () => {
    await mount();
    act(() => button('Listen').props.onPress());
    expect(fx.speak).toHaveBeenCalledWith('Guten Tag.', expect.objectContaining({ language: 'de-DE' }));

    const options = fx.speak.mock.calls[0]?.[1];
    expect(options).toEqual(expect.objectContaining({ language: 'de-DE' }));
    act(() => options?.onUnavailable?.());
    expect(screenText()).toContain('Device voice unavailable; text shown.');
  });

  it('submits the answered challenge through the governed review adapter and flushes', async () => {
    await mount();
    act(() => button('Guten').props.onPress());
    act(() => button('Tag.').props.onPress());
    await act(async () => { await button('Check').props.onPress(); });

    expect(fx.submit).toHaveBeenCalledWith(USER, 'de-a1-001', true);
    expect(fx.flush).toHaveBeenCalledWith(USER);
    expect(screenText()).toContain('Correct');
    expect(screenText()).toContain('adjective ending is fixed');
  });

  it('hands the learner answer to the tutor as a composer prefill, not a citation', async () => {
    await mount();
    act(() => button('Guten').props.onPress());
    act(() => button('Tag.').props.onPress());
    await act(async () => { await button('Check').props.onPress(); });
    act(() => button('Explain in Tutor').props.onPress());

    expect(fx.push).toHaveBeenCalledWith(expect.objectContaining({
      pathname: '/tutor/session',
      params: expect.objectContaining({
        prefill: expect.stringContaining('Guten Tag.'),
      }),
    }));
    const call = fx.push.mock.calls[0]?.[0] as { params?: { prefill?: string } } | undefined;
    expect(call?.params?.prefill).not.toContain('[Bird');
  });

  it('only asks the optional AI rail after a check, and labels its real source', async () => {
    await mount();
    expect(buttons().some((node) => label(node) === 'Explain with AI (optional)')).toBe(false);

    act(() => button('Guten').props.onPress());
    act(() => button('Tag.').props.onPress());
    await act(async () => { await button('Check').props.onPress(); });
    await act(async () => { await button('Explain with AI (optional)').props.onPress(); });

    const call = fx.explain.mock.calls[0] as unknown[] | undefined;
    expect(call?.[0]).toEqual(expect.objectContaining({ id: 'de-a1-001' }));
    expect(call?.[1]).toBe('Guten Tag.');
    expect(call?.[2]).toBe(USER);
    expect(screenText()).toContain('AI explanation: hosted tutor');
    expect(screenText()).toContain('Grounded explanation.');
  });

  it('labels a refused AI answer as the pack note, never as AI', async () => {
    fx.explain.mockResolvedValueOnce({
      text: 'adjective ending is fixed',
      source: 'pack',
      provider: 'placeholder',
      success: false,
      errorCode: 'DAILY_LIMIT',
    });
    await mount();
    act(() => button('Guten').props.onPress());
    act(() => button('Tag.').props.onPress());
    await act(async () => { await button('Check').props.onPress(); });
    await act(async () => { await button('Explain with AI (optional)').props.onPress(); });

    expect(screenText()).toContain('Pack grammar note: AI unavailable (DAILY_LIMIT)');
    expect(screenText()).not.toContain('AI explanation: hosted tutor');
  });
});
