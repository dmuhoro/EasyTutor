import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { automotiveTopicId, automotiveTopics } from '../../src/knowledge/taxonomies/automotive';

const routerPush = vi.fn();
const setTopicId = vi.fn();

const params = vi.hoisted(() => ({
  course: 'UNI-AUTO-ENGINE',
  courseTitle: 'Engine',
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

describe('university automotive module picker', () => {
  beforeEach(() => {
    routerPush.mockClear();
    setTopicId.mockClear();
  });

  it('renders the real derived topic ids and carries one into the roadmap route', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(React.createElement(UniversityCourseTopics));
    });

    const expected = automotiveTopics('UNI-AUTO-ENGINE');
    const items = tree.root.findAll((node) => (node.type as unknown) === 'TopicItem');
    expect(items).toHaveLength(expected.length);

    // Pressing a module must hand the roadmap a real UUID topicId (not a title),
    // so resolveTopicId can short-circuit it and the FK can validate the write.
    await act(async () => {
      items[0].props.onPress();
    });

    expect(setTopicId).toHaveBeenCalledWith(expected[0].id);
    expect(routerPush).toHaveBeenCalledWith({
      pathname: '/university/[course]/roadmap',
      params: {
        course: 'UNI-AUTO-ENGINE',
        topic: expected[0].title,
        topicId: automotiveTopicId('UNI-AUTO-ENGINE', expected[0].title),
        courseTitle: 'Engine',
      },
    });

    tree.unmount();
  });
});
