/**
 * Local cache reader. This package does not bundle or load an on-device model;
 * cache misses therefore fail explicitly instead of fabricating an answer.
 */

import { OfflineLessonCache } from '../offline/offlineLessonCache';
import { OfflineQuizCache } from '../offline/offlineQuizCache';
import { OfflineReasoningCache } from '../offline/offlineReasoningCache';

export interface LocalInferenceRequest {
  type: 'lesson' | 'quiz' | 'reasoning' | 'assessment';
  canonical_id: string;
  context: Record<string, unknown>;
  learner_profile?: {
    skill_level: number;
    learning_style: string;
    preferences: string[];
  };
}

export interface LocalInferenceResult {
  success: boolean;
  data: unknown;
  /** No calibrated confidence model is installed; cache presence is not confidence. */
  confidence: number | null;
  source: 'cache' | 'fallback';
  processing_time: number;
}

export class LocalInferenceEngine {
  private lessonCache = new OfflineLessonCache();
  private quizCache = new OfflineQuizCache();
  private reasoningCache = new OfflineReasoningCache();

  async executeInference(request: LocalInferenceRequest): Promise<LocalInferenceResult> {
    const startTime = Date.now();
    try {
      const cachedData = await this.readCachedData(request);
      if (cachedData !== null) {
        return {
          success: true,
          data: cachedData,
          confidence: null,
          source: 'cache',
          processing_time: Date.now() - startTime,
        };
      }

      return {
        success: false,
        data: null,
        confidence: null,
        source: 'fallback',
        processing_time: Date.now() - startTime,
      };
    } catch {
      return {
        success: false,
        data: null,
        confidence: null,
        source: 'fallback',
        processing_time: Date.now() - startTime,
      };
    }
  }

  private async readCachedData(request: LocalInferenceRequest): Promise<unknown | null> {
    switch (request.type) {
      case 'lesson':
        return (await this.lessonCache.get(request.canonical_id)) ?? null;
      case 'quiz':
        return (await this.quizCache.getMasteryAppropriateQuiz(
          request.canonical_id,
          request.learner_profile?.skill_level ?? 0.5,
        )) ?? null;
      case 'reasoning': {
        const masteryLevel = this.readNumber(request.context.mastery_level) ?? request.learner_profile?.skill_level ?? 0;
        const userGoal = this.readString(request.context.user_goal) ?? '';
        return (await this.reasoningCache.getContextualReasoning(
          request.canonical_id,
          masteryLevel,
          userGoal,
        )) ?? null;
      }
      case 'assessment':
        return null;
    }
  }

  private readNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  private readString(value: unknown): string | null {
    return typeof value === 'string' ? value : null;
  }

  async getInferenceCapabilities(): Promise<{
    supported_types: string[];
    cache_status: { lessons: number; quizzes: number; reasoning: number };
    model_status: { available: boolean; version: string };
  }> {
    const [lessons, quizzes, reasoning] = await Promise.all([
      this.lessonCache.getCacheSize(),
      this.quizCache.getCacheSize(),
      this.reasoningCache.getCacheSize(),
    ]);
    const cacheStatus = { lessons, quizzes, reasoning };
    const cacheByRequestType: Record<LocalInferenceRequest['type'], number> = {
      lesson: lessons,
      quiz: quizzes,
      reasoning,
      assessment: 0,
    };

    return {
      supported_types: Object.entries(cacheByRequestType)
        .filter(([, count]) => count > 0)
        .map(([type]) => type),
      cache_status: cacheStatus,
      model_status: { available: false, version: 'not-installed' },
    };
  }

  async warmUpModels(): Promise<void> {
    throw new Error('Local model runtime is not installed; no model was warmed up.');
  }

  async optimizeForDevice(): Promise<void> {
    throw new Error('Local model runtime is not installed; no model optimization was applied.');
  }
}
