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

describe('explore KE-IND cross-link (Sprint F)', () => {
  it('routes a KE-IND tap to the existing self-directed roadmap with the unit title', async () => {
    const tree = await mount();
    const { data } = flatListProps(tree);
    const ind = data.filter((s) => s.id.startsWith('KE-IND-'));
    expect(ind.length).toBeGreaterThanOrEqual(1);
    expect(data.some((s) => s.name === 'Smart Manufacturing')).toBe(true);

    pressCard(tree, 'KE-IND-SMART-MFG');

    expect(fx.push).toHaveBeenCalledTimes(1);
    const target = fx.push.mock.calls[0]?.[0] as {
      pathname: string;
      params?: Record<string, string>;
    };
    expect(target.pathname).toBe('/self-directed/roadmap');
    expect(target.params?.topic).toBe('Smart Manufacturing');
    expect(target.params).not.toHaveProperty('subjectId');
  });

  it('keeps SWE cards on the governed drill and others on the study route', async () => {
    const tree = await mount();

    pressCard(tree, 'UNI-SWE-PROGRAMMING');
    const sweTarget = fx.push.mock.calls[0]?.[0] as { pathname: string };
    expect(sweTarget.pathname).toBe('/swe/drill');

    fx.push.mockClear();
    const { data } = flatListProps(tree);
    const other = data.find((s) => !s.id.startsWith('KE-IND-') && !s.id.startsWith('UNI-SWE-'));
    if (!other) throw new Error('No plain subject rendered');
    pressCard(tree, other.id);
    const otherTarget = fx.push.mock.calls[0]?.[0] as { pathname: string };
    expect(otherTarget.pathname).toBe('/study');
  });

  it('adds no direct-DB, table, or portal wiring in the render layer', () => {
    const source = readFileSync(resolve(__dirname, '../../screens/explore.tsx'), 'utf8');
    expect(source).not.toMatch(/from ['"]@supabase|supabase-js|createClient/);
    expect(source).not.toMatch(/governedQueries|governedWrites|taxonomyGuards/);
    expect(source).not.toMatch(/learning_goals/);
    expect(source).not.toContain("portal_type");
    // The KE-IND branch only names the existing self-directed route.
    expect(source).toContain('/self-directed/roadmap');
  });
});
