import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fx = vi.hoisted(() => ({
  userId: 'learner-1',
  learningMode: 'high_school' as 'high_school' | 'university' | 'self_directed' | null,
  selectedSubjectId: 'hs-math' as string | null,
  list: vi.fn(),
  importNotes: vi.fn(),
}));

vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: fx.userId ? { id: fx.userId } : null }),
}));

vi.mock('../../store/roadmapStore', () => ({
  useRoadmapStore: () => ({ learningMode: fx.learningMode }),
  portalFromMode: (mode: string) => mode === 'university' ? 'university' : mode === 'self_directed' ? 'knowledge_explorer' : 'high_school',
}));

vi.mock('../../store/studyStore', () => ({
  useStudyStore: () => ({ selectedSubjectId: fx.selectedSubjectId }),
}));

vi.mock('../../lib/library', () => ({
  listPrivateDocuments: fx.list,
  importPrivateNotes: fx.importNotes,
}));

vi.mock('../../components/Sheet', () => ({
  Sheet: ({ children }: { children: React.ReactNode }) => React.createElement('Sheet', null, children),
}));

import LibraryTab from '../../screens/tabs/library';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function renderedText(tree: TestRenderer.ReactTestRenderer): string {
  return JSON.stringify(tree.toJSON());
}

function nativeInputs(tree: TestRenderer.ReactTestRenderer) {
  return tree.root.findAll((node) => String(node.type) === 'TextInput');
}

async function mount(): Promise<TestRenderer.ReactTestRenderer> {
  let tree: TestRenderer.ReactTestRenderer | undefined;
  await act(async () => {
    tree = TestRenderer.create(React.createElement(LibraryTab));
  });
  if (!tree) throw new Error('Live library tab did not render');
  return tree;
}

beforeEach(() => {
  fx.userId = 'learner-1';
  fx.learningMode = 'high_school';
  fx.selectedSubjectId = 'hs-math';
  fx.list.mockReset().mockResolvedValueOnce([]).mockResolvedValueOnce([
    { id: 'doc-1', title: 'Linear equations', createdAt: '2026-12-02T10:00:00Z' },
  ]);
  fx.importNotes.mockReset().mockResolvedValue({ stored: 1, failed: 0, total: 1 });
});

describe('live Library tab private notes import', () => {
  it('imports pasted text through the governed service and lists the saved document', async () => {
    const tree = await mount();
    const touchables = tree.root.findAll((node) => String(node.type) === 'TouchableOpacity');
    await act(async () => { touchables[touchables.length - 1].props.onPress(); });

    const inputs = nativeInputs(tree);
    expect(inputs.length).toBeGreaterThanOrEqual(3);
    await act(async () => {
      inputs[1].props.onChangeText('Linear equations');
      inputs[2].props.onChangeText('A linear equation has the form y = mx + b.');
    });

    const importAction = tree.root.findAll((node) => String(node.type) === 'TouchableOpacity').at(-2);
    if (!importAction) throw new Error('Import action was not rendered');
    await act(async () => { await importAction.props.onPress(); });

    expect(fx.importNotes).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'learner-1',
      portalType: 'high_school',
      subjectId: 'hs-math',
      title: 'Linear equations',
      text: 'A linear equation has the form y = mx + b.',
    }));
    expect(fx.list).toHaveBeenCalledTimes(2);
    expect(renderedText(tree)).toContain('Linear equations');
    expect(renderedText(tree)).toContain('Saved 1 sections to your private library.');
  });

  it('shows read failures instead of an empty-library success state', async () => {
    fx.list.mockReset().mockRejectedValue(new Error('permission denied'));
    const tree = await mount();
    expect(renderedText(tree)).toContain('permission denied');
    expect(renderedText(tree)).not.toContain('No materials yet');
  });
});
