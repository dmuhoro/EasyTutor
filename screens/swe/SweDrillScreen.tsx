import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { t } from '../../src/locales';
import { Button } from '../../components/ui/Button';
import { Text } from '../../components/ui/text';
import {
  flushSweReviewQueue,
  loadSweDailyState,
  submitSweReview,
} from '../../lib/sweReview';
import {
  getSweChallengeByLexeme,
  getSwePack,
} from '../../src/domain/swe/runtime';
import type { SweChallenge } from '../../src/domain/swe/schema';
import type { SweDailyState } from '../../lib/sweReview';

const normalize = (tokens: readonly string[]): string =>
  tokens.join(' ').replace(/\s+/g, ' ').trim();

const isCorrectAnswer = (challenge: SweChallenge, answer: string): boolean => {
  switch (challenge.type) {
    case 'recall':
      return normalize(answer.split('|')) === normalize(challenge.targetTokens);
    case 'code_cloze':
      return answer === challenge.correctOption;
    case 'concept_mcq':
      return answer === String(challenge.correctIndex);
  }
};

/** Lazy-loaded SWE drill. All product strings come from t(). */
export function SweDrillScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [state, setState] = useState<SweDailyState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [result, setResult] = useState<{ correct: boolean; note: string } | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setLoading(false);
      setError(t('sweDrillSignInRequired'));
      return () => { active = false; };
    }
    void loadSweDailyState(user.id)
      .then((loaded) => {
        if (!active) return;
        setState(loaded);
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : String(reason));
        setLoading(false);
      });
    return () => { active = false; };
  }, [user?.id]);

  const challenges = useMemo(() => {
    if (!state) return [];
    // Today's due items first; the rest of the pack follows for a full session.
    const ordered = [...state.due, ...state.profiles];
    const seen = new Set<string>();
    return ordered
      .map((profile) => (profile.subtopicId ? getSweChallengeByLexeme(profile.subtopicId) : undefined))
      .filter((challenge): challenge is SweChallenge => {
        if (!challenge || seen.has(challenge.id)) return false;
        seen.add(challenge.id);
        return true;
      });
  }, [state]);

  const challenge = challenges[challengeIndex];
  const answer = challenge?.type === 'recall'
    ? selectedTokens.join('|')
    : selectedOption ?? '';
  const packStatus = getSwePack().source_status;

  const resetAnswer = useCallback(() => {
    setSelectedTokens([]);
    setSelectedOption(null);
    setResult(null);
  }, []);

  const advance = useCallback(() => {
    resetAnswer();
    setChallengeIndex((index) => index + 1);
  }, [resetAnswer]);

  const handleCheck = async () => {
    if (!user || !challenge || !answer || result) return;
    const correct = isCorrectAnswer(challenge, answer);
    const submission = await submitSweReview(user.id, challenge.id, correct);
    setResult({ correct, note: challenge.conceptNote });
    const flush = await flushSweReviewQueue(user.id);
    setState((current) => current
      ? { ...current, queuedWrites: flush.pending, streak: submission.streak }
      : current);
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-bg">
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (error || !user) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-bg px-6">
        <Text className="text-text-primary text-center">{error ?? t('sweDrillSignInRequired')}</Text>
      </SafeAreaView>
    );
  }

  if (!challenge) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-bg px-6">
        <Text className="text-text-primary text-center">{t('sweDrillNoDue')}</Text>
        <Button variant="primary" onPress={() => router.push('/(tabs)')} className="mt-4">
          {t('continue')}
        </Button>
      </SafeAreaView>
    );
  }

  const bankTokens = challenge.type === 'recall'
    ? [...challenge.targetTokens, ...challenge.distractorTokens]
    : [];

  return (
    <SafeAreaView className="flex-1 bg-surface-bg" edges={['top']}>
      <ScrollView className="flex-1 px-5 py-6" contentContainerStyle={{ gap: 16 }}>
        <View className="flex-row items-center justify-between">
          <Text className="text-text-primary text-2xl font-bold">{t('sweDrillTitle')}</Text>
          <Text className="text-text-secondary text-xs">{t('sweDrillDue')}: {state?.due.length ?? 0}</Text>
        </View>
        <Text className="text-text-secondary text-xs">{t('source')}: {t('sweDrill')} {packStatus}</Text>
        {state && state.queuedWrites > 0 ? (
          <Text className="text-warning text-xs">
            {t('sweDrillSyncPending', { count: state.queuedWrites })}
          </Text>
        ) : null}

        {challenge.type === 'recall' ? (
          <View className="gap-3">
            <Text className="text-text-primary text-lg">{challenge.promptEn}</Text>
            <View className="min-h-12 flex-row flex-wrap gap-2 rounded-xl border border-surface-border p-3">
              {selectedTokens.map((token, index) => (
                <TouchableOpacity key={`${token}-${index}`} onPress={() => {
                  setSelectedTokens((tokens) => tokens.filter((_, tokenIndex) => tokenIndex !== index));
                }}>
                  <Text className="text-text-primary">{token}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View className="flex-row flex-wrap gap-2">
              {bankTokens.map((token, index) => (
                <Button key={`${token}-${index}`} variant="secondary" size="sm" onPress={() => {
                  setSelectedTokens((tokens) => [...tokens, token]);
                }}>
                  {token}
                </Button>
              ))}
            </View>
          </View>
        ) : null}

        {challenge.type === 'code_cloze' ? (
          <View className="gap-3">
            <Text className="text-text-primary text-lg">{challenge.promptEn}</Text>
            <Text className="text-text-secondary">
              {challenge.codeBefore} {selectedOption ?? '___'} {challenge.codeAfter}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {challenge.options.map((option) => (
                <Button
                  key={option}
                  variant={selectedOption === option ? 'primary' : 'secondary'}
                  size="sm"
                  onPress={() => setSelectedOption(option)}
                >
                  {option}
                </Button>
              ))}
            </View>
          </View>
        ) : null}

        {challenge.type === 'concept_mcq' ? (
          <View className="gap-3">
            <Text className="text-text-primary text-lg">{challenge.questionEn}</Text>
            {challenge.options.map((option, index) => (
              <Button
                key={option}
                variant={selectedOption === String(index) ? 'primary' : 'secondary'}
                onPress={() => setSelectedOption(String(index))}
              >
                {option}
              </Button>
            ))}
          </View>
        ) : null}

        {result ? (
          <View className="gap-2 rounded-xl border border-surface-border p-4">
            <Text className="text-text-primary font-semibold">
              {result.correct ? t('sweDrillCorrect') : t('sweDrillIncorrect')}
            </Text>
            <Text className="text-text-secondary">{result.note}</Text>
            <Button variant="primary" onPress={advance}>
              {t('continue')}
            </Button>
          </View>
        ) : (
          <Button variant="primary" disabled={!answer} onPress={() => { void handleCheck(); }}>
            {t('sweDrillCheck')}
          </Button>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
