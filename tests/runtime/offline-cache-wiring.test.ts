/**
 * B9 — offline-cache caller wiring pins (impl sprint, Option B keep-as-is).
 *
 * Spec: sprints/sprint_120_swe_b9_cache_trace.md.
 * Decisions recorded in sprints/sprint_121_swe_b9_impl.md:
 * - §2a Option B: LocalCognitiveStore stays unwired in production. It is a
 *   fail-closed semantic backstop ("unsupported ops reject"); production
 *   traffic flows through the three Offline*Cache modules. This file pins
 *   both halves: production-unimported AND executeGeneric still rejects.
 * - §2b Option B: lib/cache.ts stays the screen-serving cache; the B9
 *   engines stay the inference-layer cache. No screen may import the B9
 *   engine/store modules directly (pinned below; the boundary validator
 *   additionally guards the governed-DB boundary).
 * - The three Offline*Cache modules are WIRED engine-deep; the tests below
 *   pin that wiring through both engines plus the fail-closed miss contract.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocalInferenceEngine } from '../../src/runtime/local/localInferenceEngine';
import { OfflineInferenceEngine } from '../../src/runtime/offline/offlineInferenceEngine';
import { OfflineLessonCache } from '../../src/runtime/offline/offlineLessonCache';
import { OfflineQuizCache } from '../../src/runtime/offline/offlineQuizCache';
import { OfflineReasoningCache } from '../../src/runtime/offline/offlineReasoningCache';
import { LocalCognitiveStore } from '../../src/runtime/offline/localCognitiveStore';
import type { RuntimeExecution } from '../../src/runtime/types';

const PORTAL = 'high_school' as const;

function lessonExecution(canonicalId: string): RuntimeExecution {
  return {
    runtime_id: `runtime-${canonicalId}`,
    execution_mode: 'local',
    portal_type: PORTAL,
    canonical_id: canonicalId,
    latency_budget: 2000,
    memory_budget: 20 * 1024 * 1024,
    battery_budget: 1,
    fallback_strategy: 'offline_only',
    execution_priority: 'normal',
    runtime_timestamp: '2026-12-08T00:00:00.000Z',
    operation: 'inference',
  };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('B9 — engine-deep wiring of the three Offline*Cache modules', () => {
  it('serves a seeded lesson through LocalInferenceEngine.readCachedData', async () => {
    await new OfflineLessonCache().store('topic-linear-equations', {
      canonical_id: 'topic-linear-equations',
      portal_type: PORTAL,
      content: 'A linear equation has the form ax + b = 0.',
      metadata: {},
    });

    const result = await new LocalInferenceEngine().executeInference({
      type: 'lesson',
      canonical_id: 'topic-linear-equations',
      context: {},
    });

    expect(result.success).toBe(true);
    expect(result.source).toBe('cache');
    expect(result.confidence).toBeNull();
    expect(result.data).toMatchObject({
      canonical_id: 'topic-linear-equations',
      content: 'A linear equation has the form ax + b = 0.',
    });
  });

  it('serves a mastery-appropriate quiz through LocalInferenceEngine.readCachedData', async () => {
    await new OfflineQuizCache().store('quiz:topic-linear-equations', {
      canonical_id: 'topic-linear-equations',
      portal_type: PORTAL,
      mastery_level: 60,
      questions: [
        { id: 'q1', mastery_level: 60, prompt: 'Solve 2x + 3 = 7.' },
        { id: 'q2', mastery_level: 95, prompt: 'Far above this learner.' },
      ],
    });

    const result = await new LocalInferenceEngine().executeInference({
      type: 'lesson',
      canonical_id: 'nope',
      context: {},
    });
    expect(result).toMatchObject({ success: false, data: null, confidence: null, source: 'fallback' });

    const quiz = await new LocalInferenceEngine().executeInference({
      type: 'quiz',
      canonical_id: 'topic-linear-equations',
      context: {},
      learner_profile: { skill_level: 60, learning_style: 'visual', preferences: [] },
    });

    expect(quiz.success).toBe(true);
    expect(quiz.source).toBe('cache');
    const questions = quiz.data as Array<{ id: string }>;
    expect(questions.map((q) => q.id)).toEqual(['q1']);
  });

  it('serves contextual reasoning through LocalInferenceEngine.readCachedData', async () => {
    await new OfflineReasoningCache().store('reasoning:topic-linear-equations', {
      canonical_id: 'topic-linear-equations',
      portal_type: PORTAL,
      type: 'remediation',
      context: { mastery_level: 40, user_goal: 'pass kcse', active_path: [] },
    });

    const hit = await new LocalInferenceEngine().executeInference({
      type: 'reasoning',
      canonical_id: 'topic-linear-equations',
      context: { mastery_level: 45, user_goal: 'pass kcse' },
    });
    expect(hit.success).toBe(true);
    expect(hit.source).toBe('cache');

    // Context too far away must fail closed, not return a mismatched plan.
    const miss = await new LocalInferenceEngine().executeInference({
      type: 'reasoning',
      canonical_id: 'topic-linear-equations',
      context: { mastery_level: 95, user_goal: 'pass kcse' },
    });
    expect(miss).toMatchObject({ success: false, data: null, source: 'fallback' });
  });

  it('fails closed on a cache miss instead of fabricating an answer', async () => {
    const engine = new LocalInferenceEngine();
    for (const type of ['lesson', 'quiz', 'reasoning'] as const) {
      const result = await engine.executeInference({
        type,
        canonical_id: 'topic-never-seeded',
        context: {},
      });
      expect(result).toMatchObject({ success: false, data: null, confidence: null, source: 'fallback' });
    }
  });

  it('serves seeded lesson/quiz/reasoning rows through OfflineInferenceEngine.tryCache', async () => {
    const engine = new OfflineInferenceEngine();
    const lessonKey = `${PORTAL}:lesson-linear:local`;
    const quizKey = `${PORTAL}:quiz-linear:local`;
    const reasoningKey = `${PORTAL}:reasoning-linear:local`;

    await new OfflineLessonCache().store(lessonKey, {
      canonical_id: 'lesson-linear',
      portal_type: PORTAL,
      content: 'Seeded lesson.',
      metadata: {},
    });
    await new OfflineQuizCache().store(quizKey, {
      canonical_id: 'quiz-linear',
      portal_type: PORTAL,
      mastery_level: 0,
      questions: [{ id: 'q1' }],
    });
    await new OfflineReasoningCache().store(reasoningKey, {
      canonical_id: 'reasoning-linear',
      portal_type: PORTAL,
      type: 'adaptation',
      context: { mastery_level: 0, user_goal: '', active_path: [] },
    });

    for (const canonicalId of ['lesson-linear', 'quiz-linear', 'reasoning-linear']) {
      const cached = await engine.tryCache(lessonExecution(canonicalId));
      expect(cached.cache_hit).toBe(true);
      expect(cached.success).toBe(true);
      expect(cached.data).not.toBeNull();
    }

    const miss = await engine.tryCache(lessonExecution('lesson-never-seeded'));
    expect(miss).toMatchObject({ success: false, cache_hit: false, data: null });
  });
});

describe('B9 — LocalCognitiveStore stays unwired (Option B pin)', () => {
  it('is not imported by any production module', () => {
    const roots = ['src', 'lib', 'app', 'screens', 'components', 'store', 'hooks', 'services'];
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) {
          if (entry === '__tests__' || entry === 'fixtures') continue;
          walk(full);
          continue;
        }
        if (!/\.(ts|tsx|js|mjs)$/.test(entry) || /\.test\./.test(entry)) continue;
        // The store module itself defines the class; it must not import it.
        if (full.endsWith('src/runtime/offline/localCognitiveStore.ts')) continue;
        const content = readFileSync(full, 'utf8');
        // A doc comment naming the module is not a dependency; only a real
        // static import (or require) counts as wiring it into production.
        if (/from\s+['"][^'"]*localCognitiveStore['"]/.test(content)) offenders.push(full);
        if (/require\(\s*['"][^'"]*localCognitiveStore['"]/.test(content)) offenders.push(full);
      }
    };
    for (const root of roots) walk(root);
    expect(offenders).toEqual([]);
  });

  it('still rejects generic offline execution instead of fabricating', async () => {
    await expect(new LocalCognitiveStore().executeGeneric(lessonExecution('topic-linear-equations')))
      .rejects.toThrow('Generic offline execution is unsupported');
  });
});

describe('B9 — no screen bypasses the governed/cache layers into the engines (Option B pin)', () => {
  it('no render-layer file imports the B9 engine/store modules directly', () => {
    const roots = ['app', 'screens', 'components'];
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) {
          walk(full);
          continue;
        }
        if (!/\.(ts|tsx|js|mjs)$/.test(entry) || /\.test\./.test(entry)) continue;
        const content = readFileSync(full, 'utf8');
        if (/(offlineLessonCache|offlineQuizCache|offlineReasoningCache|offlineInferenceEngine|localInferenceEngine|localCognitiveStore|LocalInferenceRouter)/.test(content)) {
          offenders.push(full);
        }
      }
    };
    for (const root of roots) walk(root);
    expect(offenders).toEqual([]);
  });
});
