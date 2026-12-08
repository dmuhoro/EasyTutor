import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fx = vi.hoisted(() => ({
  push: vi.fn((..._args: unknown[]) => undefined),
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: fx.push, replace: vi.fn(), back: vi.fn() }),
}));

vi.mock('../../lib/haptics', () => ({ impactAsync: vi.fn() }));

import ExploreLibrary from '../../screens/explore';
import { SUBJECTS } from '../../lib/subjects';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function flatListProps(tree: TestRenderer.ReactTestRenderer): {
  data: Array<{ id: string; name: string }>;
  renderItem: (info: { item: { id: string; name: string } }) => React.ReactElement;
} {
  const list = tree.root.find((node) => String(node.type) === 'FlatList');
  return list.props as {
    data: Array<{ id: string; name: string }>;
    renderItem: (info: { item: { id: string; name: string } }) => React.ReactElement;
  };
}

function pressCard(tree: TestRenderer.ReactTestRenderer, subjectId: string): void {
  const { data, renderItem } = flatListProps(tree);
  const item = data.find((s) => s.id === subjectId);
  if (!item) throw new Error(`Subject card ${subjectId} was not rendered`);
  let card: TestRenderer.ReactTestRenderer | undefined;
  act(() => {
    card = TestRenderer.create(renderItem({ item }));
  });
  if (!card) throw new Error('Card did not render');
  const touchable = card.root.find((node) => String(node.type) === 'TouchableOpacity');
  act(() => {
    (touchable.props as { onPress: () => void }).onPress();
  });
}

async function mount(): Promise<TestRenderer.ReactTestRenderer> {
  let tree: TestRenderer.ReactTestRenderer | undefined;
  await act(async () => {
    tree = TestRenderer.create(React.createElement(ExploreLibrary));
  });
  if (!tree) throw new Error('Explore library did not render');
  return tree;
}

beforeEach(() => {
  fx.push.mockClear();
});

describe('explore SWE cross-link (Sprint 123)', () => {
  it('lists SWE units unfiltered and routes a SWE tap to the governed drill with the canonical id', async () => {
    const tree = await mount();
    const { data } = flatListProps(tree);
    const swe = data.filter((s) => s.id.startsWith('UNI-SWE-'));
    expect(swe.length).toBeGreaterThanOrEqual(1);
    expect(data.some((s) => s.name === 'Programming Foundations')).toBe(true);

    pressCard(tree, 'UNI-SWE-PROGRAMMING');

    expect(fx.push).toHaveBeenCalledTimes(1);
    const target = fx.push.mock.calls[0]?.[0] as {
      pathname: string;
      params?: Record<string, string>;
    };
    expect(target.pathname).toBe('/swe/drill');
    expect(target.params?.subjectId).toBe('UNI-SWE-PROGRAMMING');
    expect(target.params).not.toHaveProperty('topic');
  });

  it('keeps non-SWE cards on the /study subjectId route', async () => {
    const tree = await mount();
    const { data } = flatListProps(tree);
    const other = data.find((s) => !s.id.startsWith('UNI-SWE-'));
    if (!other) throw new Error('No non-SWE subject rendered');
    expect(SUBJECTS.length).toBeGreaterThan(1);

    pressCard(tree, other.id);

    expect(fx.push).toHaveBeenCalledTimes(1);
    const target = fx.push.mock.calls[0]?.[0] as {
      pathname: string;
      params?: Record<string, string>;
    };
    expect(target.pathname).toBe('/study');
    expect(target.params?.subjectId).toBe(other.id);
  });

  it('adds no direct-DB or knowledge_explorer-scoped SWE path in the render layer', () => {
    const source = readFileSync(resolve(__dirname, '../../screens/explore.tsx'), 'utf8');
    expect(source).not.toMatch(/from ['"]@supabase|supabase-js|createClient/);
    expect(source).not.toMatch(/governedQueries|governedWrites|taxonomyGuards/);
    expect(source).not.toMatch(/knowledge_explorer/);

    const review = readFileSync(resolve(__dirname, '../../lib/sweReview.ts'), 'utf8');
    expect(review).toContain("const SWE_PORTAL: PortalType = 'university'");
    expect(review).toContain('portalType: SWE_PORTAL');
  });
});
