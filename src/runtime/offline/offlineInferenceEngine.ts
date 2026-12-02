/**
 * OFFLINE INFERENCE ENGINE
 *
 * Provides offline cognitive capabilities:
 * - Cached lesson delivery
 * - Offline quiz execution
 * - Local reasoning and adaptation
 * - Recovery synchronization
 */

import { RuntimeExecution } from '../types';
import { OfflineLessonCache } from './offlineLessonCache';
import { OfflineQuizCache } from './offlineQuizCache';
import { OfflineReasoningCache } from './offlineReasoningCache';
import { Telemetry } from '../../observability/telemetry';

export interface OfflineExecutionResult {
  success: boolean;
  data: unknown;
  memory_used: number | null;
  battery_impact: number | null;
  cache_hit: boolean;
  recovery_needed: boolean;
}

export class OfflineInferenceEngine {
  private lessonCache = new OfflineLessonCache();
  private quizCache = new OfflineQuizCache();
  private reasoningCache = new OfflineReasoningCache();

  async tryCache(execution: RuntimeExecution): Promise<OfflineExecutionResult> {
    const cacheKey = this.generateCacheKey(execution);

    // Try lesson cache
    if (execution.canonical_id.includes('lesson')) {
      const lessonResult = await this.lessonCache.get(cacheKey);
      if (lessonResult) {
        return {
          success: true,
          data: lessonResult,
          memory_used: null,
          battery_impact: null,
          cache_hit: true,
          recovery_needed: false,
        };
      }
    }

    // Try quiz cache
    if (execution.canonical_id.includes('quiz')) {
      const quizResult = await this.quizCache.get(cacheKey);
      if (quizResult) {
        return {
          success: true,
          data: quizResult,
          memory_used: null,
          battery_impact: null,
          cache_hit: true,
          recovery_needed: false,
        };
      }
    }

    // Try reasoning cache
    const reasoningResult = await this.reasoningCache.get(cacheKey);
    if (reasoningResult) {
      return {
        success: true,
        data: reasoningResult,
        memory_used: null,
        battery_impact: null,
        cache_hit: true,
        recovery_needed: false,
      };
    }

    return {
      success: false,
      data: null,
      memory_used: null,
      battery_impact: null,
      cache_hit: false,
      recovery_needed: false,
    };
  }

  async execute(execution: RuntimeExecution): Promise<OfflineExecutionResult> {
    try {
      let result: unknown;

      switch (execution.canonical_id.split('-')[0]) {
        case 'lesson':
          result = await this.executeOfflineLesson(execution);
          break;

        case 'quiz':
          result = await this.executeOfflineQuiz(execution);
          break;

        case 'reasoning':
          result = await this.executeOfflineReasoning(execution);
          break;

        default:
          throw new Error(`Offline execution is not supported for ${execution.operation ?? 'unknown'} requests.`);
      }

      // Cache successful results
      await this.cacheResult(execution, result);

      Telemetry.emit({
        event: 'OFFLINE_EXECUTION_COMPLETED',
        source: 'runtime',
        portalType: execution.portal_type,
        canonicalId: execution.canonical_id,
        payload: {
          execution_id: execution.runtime_id,
          success: true,
          memory_used: null,
          battery_impact: null,
        },
      });

      return {
        success: true,
        data: result,
        memory_used: null,
        battery_impact: null,
        cache_hit: false,
        recovery_needed: false,
      };

    } catch (error) {
      Telemetry.emit({
        event: 'OFFLINE_EXECUTION_FAILED',
        source: 'runtime',
        portalType: execution.portal_type,
        canonicalId: execution.canonical_id,
        payload: {
          execution_id: execution.runtime_id,
          error: (error as Error).message,
        },
      });

      return {
        success: false,
        data: null,
        memory_used: null,
        battery_impact: null,
        cache_hit: false,
        recovery_needed: true,
      };
    }
  }

  private async executeOfflineLesson(execution: RuntimeExecution): Promise<unknown> {
    // Deliver only a lesson already stored in the local offline cache.
    const lessonData = await this.lessonCache.getLesson(execution.canonical_id);

    if (!lessonData) {
      throw new Error('Lesson not available offline');
    }

    return {
      type: 'lesson',
      content: lessonData,
      offline: true,
      execution_id: execution.runtime_id,
    };
  }

  private async executeOfflineQuiz(execution: RuntimeExecution): Promise<unknown> {
    // Deliver only a quiz already stored in the local offline cache.
    const quizData = await this.quizCache.getQuiz(execution.canonical_id);

    if (!quizData) {
      throw new Error('Quiz not available offline');
    }

    return {
      type: 'quiz',
      questions: quizData,
      offline: true,
      execution_id: execution.runtime_id,
    };
  }

  private async executeOfflineReasoning(execution: RuntimeExecution): Promise<unknown> {
    // Read cached reasoning data; unavailable content returns an explicit fallback.
    const reasoningData = await this.reasoningCache.getReasoning(execution.canonical_id);

    if (!reasoningData) {
      throw new Error('Reasoning content is not available in the offline cache.');
    }

    return {
      type: 'reasoning',
      ...reasoningData,
      offline: true,
      execution_id: execution.runtime_id,
    };
  }

  private async cacheResult(execution: RuntimeExecution, result: unknown): Promise<void> {
    const cacheKey = this.generateCacheKey(execution);

    try {
      if (execution.canonical_id.includes('lesson')) {
        await this.lessonCache.store(cacheKey, result);
      } else if (execution.canonical_id.includes('quiz')) {
        await this.quizCache.store(cacheKey, result);
      } else {
        await this.reasoningCache.store(cacheKey, result);
      }
    } catch (error) {
      // Cache failure shouldn't break execution
      Telemetry.emit({
        event: 'OFFLINE_CACHE_FAILED',
        source: 'runtime',
        payload: {
          execution_id: execution.runtime_id,
          error: (error as Error).message,
        },
      });
    }
  }

  private generateCacheKey(execution: RuntimeExecution): string {
    return `${execution.portal_type}:${execution.canonical_id}:${execution.execution_mode}`;
  }
}
