/**
 * B9 — offline quiz/lesson path proven against the REAL study screen
 * (impl sprint, Option B keep-as-is).
 *
 * Spec: sprints/sprint_120_swe_b9_cache_trace.md §3.
 * §2b decision (Option B): lib/cache.ts (`cache_res_*` / `cache_topics_*`)
 * stays the screen-serving cache; the B9 inference-layer caches
 * (`offline_*`) stay behind the engines and no screen imports them
 * (pinned in tests/runtime/offline-cache-wiring.test.ts). So this test
 * seeds the OWNING layer's keys and asserts:
 *  1. offline + seeded `cache_res_*` → the real StudyTab renders the
 *     cached lesson/quiz answer with NO network call and no fabrication;
 *  2. offline + nothing seeded → the honest offline empty state, still
 *     no network call and no fabricated fill;
 *  3. offline topic rail shows only cached topics (owning layer), while
 *     the absence of every `offline_*` key changes nothing;
 *  4. online failure → the request is queued, and replay via askTutor
 *     preserves the queued payload exactly once (idempotent, no drop).
 */
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCachedResponse, saveResponse } from '../../lib/cache';
import { SUBJECTS } from '../../lib/subjects';
import { useStudyStore } from '../../store/studyStore';

const net = vi.hoisted(() => ({ connected: false }));
const fx = vi.hoisted(() => ({
  askTutor: vi.fn(),
  retrieve: vi.fn(async () => [] as unknown[]),
  chapters: vi.fn(async () => [] as unknown[]),
}));

vi.mock('react-native', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-native')>();
  return {
    ...actual,
    Animated: {
      ...actual.Animated,
      sequence: () => ({ start: () => {} }),
      loop: () => ({ start: () => {} }),
    },
  };
});

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), setParams: vi.fn() }),
  useLocalSearchParams: () => ({}),
  usePathname: () => '/(tabs)/study',
}));

vi.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => ({ isConnected: net.connected }),
  default: { fetch: async () => ({ isConnected: net.connected }) },
}));

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, askTutor: fx.askTutor };
});

vi.mock('../../lib/retrieval', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, retrieveRelevantChunks: fx.retrieve, getAvailableChapters: fx.chapters };
});

vi.mock('../../lib/stt', () => ({ startListening: async () => null }));
vi.mock('../../lib/voiceTutor', () => ({ handleVoiceQuery: async () => null }));

import StudyTab from '../../screens/tabs/study';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SUBJECT = SUBJECTS[0];
const TOPIC = SUBJECT.topics[0].title;
const OTHER_TOPICS = SUBJECT.topics.slice(1).map((t) => t.title);
const CACHED_ANSWER = 'Cached lesson: a linear equation has the form ax + b = 0.';

interface Message {
  id: string;
  role: string;
  content: string;
  source?: string;
  isCached?: boolean;
}

function flatLists(tree: TestRenderer.ReactTestRenderer): TestRenderer.ReactTestInstance[] {
  return tree.root.findAll((node) => (node.type as unknown) === 'FlatList');
}

function messagesList(tree: TestRenderer.ReactTestRenderer): TestRenderer.ReactTestInstance {
  // The messages list is the only non-horizontal FlatList (topics and chapter
  // rails are horizontal). Matching on `data` shape is unsafe: an empty
  // offline rail and an empty message list both satisfy `[].every(...)`.
  const lists = flatLists(tree);
  const found = lists.find((list) => list.props.horizontal !== true);
  if (!found) throw new Error(`messages FlatList not found (${lists.length} lists)`);
  return found;
}

function topicsList(tree: TestRenderer.ReactTestRenderer): TestRenderer.ReactTestInstance {
  const lists = flatLists(tree);
  const found = lists.find((list) => list.props.horizontal === true);
  if (!found) throw new Error(`topics FlatList not found (${lists.length} lists)`);
  return found;
}

function messageData(tree: TestRenderer.ReactTestRenderer): Message[] {
  return messagesList(tree).props.data as Message[];
}

async function typeAndSend(tree: TestRenderer.ReactTestRenderer, text: string): Promise<void> {
  const input = tree.root.findAll(
    (node) => (node.type as unknown) === 'TextInput' && typeof node.props.onChangeText === 'function',
  )[0];
  if (!input) throw new Error('TextInput not found');
  await act(async () => {
    input.props.onChangeText(text);
  });
  const send = tree.root
    .findAll((node) => node.props?.accessibilityRole === 'button')
    .find((node) => node.props.accessibilityLabel === 'Send');
  if (!send) throw new Error('Send button not found');
  await act(async () => {
    await send.props.onPress();
  });
  await act(async () => {});
}

async function mount(): Promise<TestRenderer.ReactTestRenderer> {
  let tree!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = TestRenderer.create(<StudyTab />);
  });
  // Settle the persisted-store rehydration before interacting: a rehydrate
  // landing mid queue-replay would refire the replay effect with the same
  // pending array and double-deliver (pre-existing race, out of B9 scope).
  for (let i = 0; i < 20 && !useStudyStore.persist.hasHydrated(); i++) {
    await act(async () => {});
  }
  await act(async () => {});
  return tree;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  fx.askTutor.mockReset();
  fx.retrieve.mockClear();
  fx.chapters.mockClear();
  const store = useStudyStore.getState();
  store.clearSession();
  store.clearPendingAIRequests();
  store.setSelectedSubject(SUBJECT.id);
  store.setSelectedTopic(TOPIC);
});

describe('B9 — real StudyTab offline path on the owning cache layer', () => {
  it('renders the seeded cached answer offline with no network call', async () => {
    net.connected = false;
    await saveResponse(SUBJECT.id, TOPIC, 'Explain', CACHED_ANSWER);

    const tree = await mount();
    await typeAndSend(tree, 'What is x?');

    const data = messageData(tree);
    const assistant = data.filter((m) => m.role === 'assistant');
    expect(assistant.length).toBeGreaterThanOrEqual(1);
    expect(assistant[assistant.length - 1]).toMatchObject({
      content: CACHED_ANSWER,
      source: 'cache',
      isCached: true,
    });
    expect(fx.askTutor).not.toHaveBeenCalled();
    tree.unmount();
  });

  it('shows the honest offline empty state when nothing is cached', async () => {
    net.connected = false;
    const tree = await mount();
    await typeAndSend(tree, 'What is x?');

    const data = messageData(tree);
    const assistant = data.filter((m) => m.role === 'assistant');
    expect(assistant.length).toBeGreaterThanOrEqual(1);
    expect(assistant[assistant.length - 1].content).toContain('offline');
    expect(fx.askTutor).not.toHaveBeenCalled();
    tree.unmount();
  });

  it('limits the offline topic rail to cached topics; B9 keys change nothing', async () => {
    net.connected = false;
    await saveResponse(SUBJECT.id, TOPIC, 'Explain', CACHED_ANSWER);
    // No offline_* key is ever seeded; the rail must not depend on them.
    expect(await AsyncStorage.getItem(`offline_lesson_cache:${SUBJECT.id}`)).toBeNull();

    const tree = await mount();
    const titles = (topicsList(tree).props.data as Array<{ title: string }>).map((t) => t.title);
    expect(titles).toContain(TOPIC);
    for (const other of OTHER_TOPICS) expect(titles).not.toContain(other);
    tree.unmount();
  });

  it('queues a failed request and replays the exact payload once on reconnect', async () => {
    net.connected = true;
    fx.askTutor
      .mockResolvedValueOnce({ success: false, error: 'boom' })
      .mockResolvedValue({ success: true, data: 'Live answer.', provider: 'hosted_proxy' });

    const tree = await mount();
    await typeAndSend(tree, 'Explain this while online');

    // The failure path enqueues; the reconnect effect replays through askTutor.
    for (let i = 0; i < 20 && useStudyStore.getState().pendingAIRequests.length > 0; i++) {
      await act(async () => {});
    }
    expect(useStudyStore.getState().pendingAIRequests).toEqual([]);
    expect(fx.askTutor.mock.calls.length).toBeGreaterThanOrEqual(2);
    const [firstPrompt, firstMessages] = fx.askTutor.mock.calls[0];
    const replay = fx.askTutor.mock.calls.slice(1).find(
      ([prompt, messages]) => prompt === firstPrompt && JSON.stringify(messages) === JSON.stringify(firstMessages),
    );
    expect(replay).toBeDefined();

    const persisted = await getCachedResponse(
      SUBJECT.id,
      TOPIC,
      'Explain',
    );
    expect(persisted).toBe('Live answer.');
    const liveAnswers = messageData(tree).filter(
      (m) => m.role === 'assistant' && m.content === 'Live answer.',
    );
    expect(liveAnswers).toHaveLength(1);
    tree.unmount();
  });
});
