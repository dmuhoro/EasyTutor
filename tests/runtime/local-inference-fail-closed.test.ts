import { describe, expect, it } from 'vitest';
import { LocalInferenceEngine } from '../../src/runtime/local/localInferenceEngine';
import { LocalInferenceRouter } from '../../src/runtime/local/localInferenceRouter';
import { LocalCognitiveStore } from '../../src/runtime/offline/localCognitiveStore';
import type { RuntimeExecution } from '../../src/runtime/types';

const execution: RuntimeExecution = {
  runtime_id: 'runtime-test',
  execution_mode: 'local',
  portal_type: 'high_school',
  canonical_id: 'topic-linear-equations',
  latency_budget: 2000,
  memory_budget: 20 * 1024 * 1024,
  battery_budget: 1,
  fallback_strategy: 'offline_only',
  execution_priority: 'normal',
  runtime_timestamp: '2026-12-02T00:00:00.000Z',
  operation: 'inference',
};

describe('local inference capability truth', () => {
  it('fails explicitly on a cache miss when no local model is installed', async () => {
    const result = await new LocalInferenceEngine().executeInference({
      type: 'assessment',
      canonical_id: execution.canonical_id,
      context: {},
    });

    expect(result).toMatchObject({ success: false, data: null, confidence: null, source: 'fallback' });

    const capabilities = await new LocalInferenceEngine().getInferenceCapabilities();
    expect(capabilities.supported_types).toEqual([]);
    expect(capabilities.model_status).toEqual({ available: false, version: 'not-installed' });
  });

  it('does not route an unsupported runtime operation to fabricated lesson content', async () => {
    const result = await new LocalInferenceRouter().execute(execution);

    expect(result.success).toBe(false);
    expect(result.data).toEqual({ error: 'No installed local model handles this operation.' });
    expect(result.confidence).toBeNull();
  });

  it('rejects generic offline execution rather than returning a success-shaped envelope', async () => {
    await expect(new LocalCognitiveStore().executeGeneric(execution))
      .rejects.toThrow('Generic offline execution is unsupported');
  });
});
