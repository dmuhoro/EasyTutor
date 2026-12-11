import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  mechatronicsTopicId,
  mechatronicsTopics,
} from '../../src/knowledge/taxonomies/mechatronics';

const routerPush = vi.fn();
const setTopicId = vi.fn();

const params = vi.hoisted(() => ({
  course: 'UNI-IMT-DIP-PLC',
  courseTitle: 'PLC Control Systems',
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: routerPush, back: vi.fn(), replace: vi.fn() }),
  useLocalSearchParams: () => params,
}));

vi.mock('../../store/roadmapStore', () => ({
  useRoadmapStore: () => ({ setTopicId }),
}));

vi.mock('../../lib/haptics', () => ({ impactAsync: vi.fn() }));

vi.mock('../../components/TopicList', () => ({
  TopicList: ({ topics, onPress }: {
    topics: { id: string; title: string }[];
    onPress: (topic: { id: string; title: string }) => void;
  }) =>
    React.createElement(
      'TopicList',
      null,
      topics.map((topic) =>
        React.createElement('TopicItem', {
          key: topic.id,
          onPress: () => onPress(topic),
        }),
      ),
    ),
}));

import UniversityCourseTopics from '../../screens/university/[course]/topics';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('university imt module picker', () => {
  beforeEach(() => {
    routerPush.mockClear();
    setTopicId.mockClear();
  });

  it('renders the real derived topic ids and carries one into the roadmap route', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(React.createElement(UniversityCourseTopics));
    });

    const expected = mechatronicsTopics('UNI-IMT-DIP-PLC');
    const items = tree.root.findAll((node) => (node.type as unknown) === 'TopicItem');
    expect(items).toHaveLength(expected.length);

    // Pressing a module must hand the roadmap a real UUID topicId (not a
    // title), so resolveTopicId can short-circuit it and the FK can validate
    // the write.
    await act(async () => {
      items[0].props.onPress();
    });

    expect(setTopicId).toHaveBeenCalledWith(expected[0].id);
    expect(routerPush).toHaveBeenCalledWith({
      pathname: '/university/[course]/roadmap',
      params: {
        course: 'UNI-IMT-DIP-PLC',
        topic: expected[0].title,
        topicId: mechatronicsTopicId('UNI-IMT-DIP-PLC', expected[0].title),
        courseTitle: 'PLC Control Systems',
      },
    });

    tree.unmount();
  });

  it('keeps the picker lazy: no engine or database imports on the pick path', () => {
    const source = readFileSync(
      resolve(__dirname, '../../screens/university/[course]/topics.tsx'),
      'utf8',
    );
    for (const forbidden of [
      'QuizEngine',
      'learningOrchestrator',
      'governedWrite',
      'governedQuery',
      'getSupabaseClient',
      '@supabase/supabase-js',
      'runSubjectJourney',
    ]) {
      expect(source).not.toContain(forbidden);
    }
  });
});
