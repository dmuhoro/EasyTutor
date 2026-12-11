import { beforeEach, describe, expect, it } from 'vitest';
import { mockSupabase, TEST_USER_ID } from '../utils/mockSupabase';
import { useRoadmapStore, type CustomRoadmap } from '../../store/roadmapStore';
import { warmLearningPort } from '../utils/warmLearningPort';

/**
 * Sprint F — the 4-node industrial DAG round-trips through
 * `learning_goals.data`: an exact mechatronics unit title saves tier /
 * domainNode / ordered domainPath, progress syncs preserve them, fetches
 * rehydrate them onto the roadmap for the existing self-directed screens,
 * and forged stored values are refused on load.
 */
describe('learning_goals industrial DAG round-trip (Sprint F)', () => {
  warmLearningPort();

  const days = [{ day: 1, title: 'Day 1', tasks: ['Task A'] }];

  const imtRoadmap = (topic: string): CustomRoadmap => ({
    id: `id-${topic}`,
    topic,
    title: topic,
    days,
    learningMode: 'self_directed',
    createdAt: new Date().toISOString(),
  });

  beforeEach(() => {
    mockSupabase.reset();
    useRoadmapStore.getState().setUserId(TEST_USER_ID);
    useRoadmapStore.getState().setLearningMode('self_directed');
    useRoadmapStore.setState({ roadmaps: [], checkedTasks: {}, pendingTaskSyncs: [] });
  });

  it('saves tier, domain node and ordered path for an exact unit title', async () => {
    const store = useRoadmapStore.getState();
    await store.saveRoadmap(imtRoadmap('Smart Manufacturing'), 'self_directed');

    const goals = mockSupabase.db.learning_goals;
    expect(goals).toHaveLength(1);
    expect(goals[0].data.tier).toBe('postgrad');
    expect(goals[0].data.domainNode).toBe('factory_ops');
    expect(goals[0].data.domainPath).toEqual(['cyber_physical', 'machine_cell', 'factory_ops']);
  });

  it('saves no domain keys for a free-form topic (backward compatible)', async () => {
    const store = useRoadmapStore.getState();
    await store.saveRoadmap(imtRoadmap('Quantum Computing Basics'), 'self_directed');

    const goals = mockSupabase.db.learning_goals;
    expect(goals).toHaveLength(1);
    expect(goals[0].data).not.toHaveProperty('tier');
    expect(goals[0].data).not.toHaveProperty('domainNode');
    expect(goals[0].data).not.toHaveProperty('domainPath');
  });

  it('preserves domain tags across progress syncs and rehydrates them on fetch', async () => {
    const store = useRoadmapStore.getState();
    const roadmap = imtRoadmap('Smart Manufacturing');
    store.addRoadmap(roadmap);
    await store.saveRoadmap(roadmap, 'self_directed');

    store.toggleTask(roadmap.id, 1, 'Task A');
    await store.saveTaskProgressToCloud(roadmap.id);
    expect(mockSupabase.db.learning_goals[0].data.domainPath).toEqual([
      'cyber_physical',
      'machine_cell',
      'factory_ops',
    ]);

    useRoadmapStore.setState({ roadmaps: [], checkedTasks: {} });
    await useRoadmapStore.getState().fetchSavedRoadmaps();
    const loaded = useRoadmapStore.getState().roadmaps.find((r) => r.topic === 'Smart Manufacturing');
    expect(loaded?.tier).toBe('postgrad');
    expect(loaded?.domainNode).toBe('factory_ops');
    expect(loaded?.domainPath).toEqual(['cyber_physical', 'machine_cell', 'factory_ops']);
  });

  it('refuses forged stored tags on load (fail closed, display only)', async () => {
    mockSupabase.db.learning_goals.push({
      id: 'goal-forged',
      user_id: TEST_USER_ID,
      topic: 'Smart Manufacturing',
      portal_type: 'knowledge_explorer',
      created_at: new Date().toISOString(),
      data: {
        title: 'Smart Manufacturing',
        days,
        tier: 'masters',
        domainNode: 'engine_room',
        domainPath: ['engine_room', 'factory_ops'],
      },
    });

    await useRoadmapStore.getState().fetchSavedRoadmaps();
    const loaded = useRoadmapStore.getState().roadmaps.find((r) => r.topic === 'Smart Manufacturing');
    expect(loaded).toBeDefined();
    expect(loaded?.tier).toBeUndefined();
    expect(loaded?.domainNode).toBeUndefined();
    expect(loaded?.domainPath).toBeUndefined();
  });
});
