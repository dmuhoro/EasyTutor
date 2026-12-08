import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateQuizQuestion } from './api';
import { SUBJECTS } from './subjects';

/**
 * KEY OWNERSHIP (B9, Option B — intentional layer split, do not "unify"):
 * - Screen-serving cache (THIS module, read by screens/tabs/study.tsx):
 *   `cache_res_*` (rendered answers), `cache_topics_*` (offline rail),
 *   `cache_quiz_*` (prefetched quizzes).
 * - Inference-layer cache (engines only, never imported by screens):
 *   `offline_lesson_cache:*`, `offline_quiz_cache:*`,
 *   `offline_reasoning_cache:*` (src/runtime/offline/*), plus the unwired
 *   `cognitive_state:*` / `execution_record:*` fail-closed backstop
 *   (src/runtime/offline/localCognitiveStore.ts).
 * Screens render from this module's keys; absence of `offline_*` keys must
 * never change what a screen renders. Pinned by
 * tests/screens/study-offline-cache.test.tsx and
 * tests/runtime/offline-cache-wiring.test.ts.
 */

export const saveResponse = async (subjectId: string, topic: string, mode: string, response: string) => {
  const key = `cache_res_${subjectId}_${topic}_${mode}`;
  await AsyncStorage.setItem(key, response);
  
  const cachedTopicsKey = `cache_topics_${subjectId}`;
  const existing = await AsyncStorage.getItem(cachedTopicsKey);
  const topics: string[] = existing ? JSON.parse(existing) : [];
  if (!topics.includes(topic)) {
    topics.push(topic);
    await AsyncStorage.setItem(cachedTopicsKey, JSON.stringify(topics));
  }
};

export const getCachedResponse = async (subjectId: string, topic: string, mode: string) => {
  const key = `cache_res_${subjectId}_${topic}_${mode}`;
  return await AsyncStorage.getItem(key);
};

export const getCachedTopicsForSubject = async (subjectId: string): Promise<string[]> => {
  const key = `cache_topics_${subjectId}`;
  const existing = await AsyncStorage.getItem(key);
  return existing ? JSON.parse(existing) : [];
};

export const saveQuizQuestions = async (subjectId: string, questions: unknown[]) => {
  const key = `cache_quiz_${subjectId}`;
  await AsyncStorage.setItem(key, JSON.stringify(questions));
};

export const getCachedQuizQuestions = async (subjectId: string): Promise<unknown[]> => {
  const key = `cache_quiz_${subjectId}`;
  const existing = await AsyncStorage.getItem(key);
  return existing ? JSON.parse(existing) : [];
};

export const preloadQuizCache = async () => {
  const isPreloaded = await AsyncStorage.getItem('quiz_cache_initialized');
  if (isPreloaded === 'true') return;

  console.log('Preloading quiz cache for offline usage...');
  for (const subject of SUBJECTS) {
    const questions = [];
    // Just fetch 3 questions for the first topic to avoid massive API spam during demo
    for (let i = 0; i < 3; i++) {
      const topic = subject.topics[0];
      if (!topic) continue;
      const res = await generateQuizQuestion(subject.name, topic.title);
      if (res.success && res.data) {
        questions.push(res.data);
      }
    }
    await saveQuizQuestions(subject.id, questions);
  }
  await AsyncStorage.setItem('quiz_cache_initialized', 'true');
  console.log('Quiz cache preloaded!');
};

const memoryCache = new Map<string, unknown>();
const MAX_CACHE_ITEMS = 50;

export const getMemoryCachedResponse = (
  key: string
) => {
  return memoryCache.get(key);
};

export const setMemoryCachedResponse = (
  key: string,
  value: unknown
) => {
  if (memoryCache.size >= MAX_CACHE_ITEMS) {
    const firstKey = memoryCache.keys().next().value;
    if (firstKey !== undefined) {
      memoryCache.delete(firstKey);
      console.log(`[CACHE] Evicted item to maintain max ${MAX_CACHE_ITEMS}`);
    }
  }
  memoryCache.set(key, value);
};
