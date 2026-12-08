import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RetentionProfile } from '../../lib/spacedRepetitionEngine';

const USER = 'swe-user-1';

const fx = vi.hoisted(() => ({
  push: vi.fn((..._args: unknown[]) => undefined),
  load: vi.fn((..._args: unknown[]) => Promise.resolve({} as unknown)),
  submit: vi.fn((..._args: unknown[]) => Promise.resolve({} as unknown)),
  flush: vi.fn((..._args: unknown[]) => Promise.resolve({} as unknown)),
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: fx.push, replace: vi.fn(), back: vi.fn() }),
}));

vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'swe-user-1' } }),
}));

vi.mock('../../lib/sweReview', () => ({
  loadSweDailyState: (...args: unknown[]) => fx.load(...args),
  submitSweReview: (...args: unknown[]) => fx.submit(...args),
  flushSweReviewQueue: (...args: unknown[]) => fx.flush(...args),
}));

import { SweDrillScreen } from '../../screens/swe/SweDrillScreen';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NOW = new Date('2026-12-08T10:00:00.000Z').toISOString();

const profile: RetentionProfile = {
  id: 'profile-function-def',
  level: 'subtopic',
  subjectId: 'UNI-SWE-FOUNDATIONS',
  topicId: 'swe-foundations:programming',
  subtopicId: 'lex-swe-function-def',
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
    tree = TestRenderer.create(<SweDrillScreen />);
  });
}

beforeEach(() => {
  fx.push.mockReset();
  fx.load.mockReset();
  fx.submit.mockReset();
  fx.flush.mockReset();
  fx.load.mockResolvedValue({
    profiles: [profile],
    due: [profile],
    streak: { lastActiveDate: null, currentStreak: 0, streakDays: 0 },
    queuedWrites: 0,
    seededCount: 6,
  });
  fx.submit.mockResolvedValue({
    profile: { ...profile, reviewStage: 2 },
    streak: { lastActiveDate: '2026-12-08', currentStreak: 1, streakDays: 1 },
    queuedWrites: 0,
  });
  fx.flush.mockResolvedValue({ flushed: 1, pending: 0, failures: [] });
});

describe('SWE drill — real lazy screen on the SWE review path', () => {
  it('loads due lexemes and surfaces the DRAFT pack status, never an official claim', async () => {
    await mount();
    expect(fx.load).toHaveBeenCalledWith(USER);
    expect(screenText()).toContain("Today's SWE");
    expect(screenText()).toContain('DRAFT');
    expect(screenText()).toContain('A function returns a value.');
  });

  it('submits the answered challenge through the governed review adapter and flushes', async () => {
    await mount();
    act(() => button('A').props.onPress());
    act(() => button('function').props.onPress());
    act(() => button('returns').props.onPress());
    act(() => button('a').props.onPress());
    act(() => button('value.').props.onPress());
    await act(async () => { await button('Check').props.onPress(); });

    expect(fx.submit).toHaveBeenCalledWith(USER, 'swe-fnd-001', true);
    expect(fx.flush).toHaveBeenCalledWith(USER);
    expect(screenText()).toContain('Correct');
  });

  it('renders the honest no-due empty state when the drill set is unknown or empty', async () => {
    fx.load.mockResolvedValue({
      profiles: [],
      due: [],
      streak: { lastActiveDate: null, currentStreak: 0, streakDays: 0 },
      queuedWrites: 0,
      seededCount: 0,
    });
    await mount();
    expect(screenText()).toContain('No reviews due');
  });
});
