import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { t } from '../../src/locales';
import { Button } from '../../components/ui/Button';
import { Text } from '../../components/ui/text';
import {
  flushGermanReviewQueue,
  loadGermanDailyState,
  submitGermanReview,
} from '../../lib/germanReview';
import { speakText, stopSpeaking } from '../../lib/tts';
import {
  requestGermanExplanation,
  type GermanExplanationResult,
} from '../../lib/germanExplanation';
import {
  getChallengeByLexeme,
  getGermanPack,
} from '../../src/domain/language/runtime';
import type { Challenge } from '../../src/domain/language/schema';
import type { GermanDailyState } from '../../lib/germanReview';

const GERMAN_VOICE = 'de-DE';

const normalize = (tokens: readonly string[]): string =>
  tokens.join(' ').replace(/\s+/g, ' ').trim();

const isCorrectAnswer = (challenge: Challenge, answer: string): boolean => {
  switch (challenge.type) {
    case 'word_bank':
      return normalize(answer.split('|')) === normalize(challenge.targetTokens);
    case 'article_cloze':
      return answer === challenge.correctOption;
    case 'context_mcq':
      return answer === String(challenge.correctIndex);
  }
};

/** Lazy-loaded German drill. All product strings come from t(). */
export function LanguageDrillScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [state, setState] = useState<GermanDailyState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [result, setResult] = useState<{ correct: boolean; note: string } | null>(null);
  const [ttsUnavailable, setTtsUnavailable] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<GermanExplanationResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user) {
      setLoading(false);
      setError(t('germanDrillSignInRequired'));
      return () => { active = false; };
    }
    void loadGermanDailyState(user.id)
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
    return () => { active = false; stopSpeaking(); };
  }, [user?.id]);

  const challenges = useMemo(() => {
    if (!state) return [];
    // Today's due items first; the rest of the pack follows for a full session.
    const ordered = [...state.due, ...state.profiles];
    const seen = new Set<string>();
    return ordered
      .map((profile) => (profile.subtopicId ? getChallengeByLexeme(profile.subtopicId) : undefined))
      .filter((challenge): challenge is Challenge => {
        if (!challenge || seen.has(challenge.id)) return false;
        seen.add(challenge.id);
        return true;
      });
  }, [state]);

  const challenge = challenges[challengeIndex];
  const answer = challenge?.type === 'word_bank'
    ? selectedTokens.join('|')
    : selectedOption ?? '';
  const packStatus = getGermanPack().source_status;

  const resetAnswer = useCallback(() => {
    setSelectedTokens([]);
    setSelectedOption(null);
    setResult(null);
    setTtsUnavailable(false);
    setAiExplanation(null);
    setAiLoading(false);
  }, []);

  const advance = useCallback(() => {
    resetAnswer();
    setChallengeIndex((index) => index + 1);
  }, [resetAnswer]);

  const handleCheck = async () => {
    if (!user || !challenge || !answer || result) return;
    const correct = isCorrectAnswer(challenge, answer);
    const submission = await submitGermanReview(user.id, challenge.id, correct);
    setResult({ correct, note: challenge.grammarNote });
    const flush = await flushGermanReviewQueue(user.id);
    setState((current) => current
      ? { ...current, queuedWrites: flush.pending, streak: submission.streak }
      : current);
  };

  const handleExplain = () => {
    if (!challenge) return;
    const sentence = challenge.ttsTextDe ?? challenge.grammarNote;
    const mine = answer || t('germanDrillAnswered');
    void router.push({
      pathname: '/tutor/session',
      params: {
        subject: t('germanDrill'),
        topic: t('germanDrillTitle'),
        prefill: `${t('germanDrillExplain')}: ${sentence}. ${t('germanDrillAnswered')}: ${mine}. ${challenge.grammarNote}`,
      },
    });
  };

  const handleAskAi = async () => {
    if (!challenge || aiLoading) return;
    setAiLoading(true);
    try {
      const explanation = await requestGermanExplanation(
        challenge,
        answer.split('|').join(' '),
        user?.id,
      );
      setAiExplanation(explanation);
    } finally {
      setAiLoading(false);
    }
  };

  const explanationLabel = (explanation: GermanExplanationResult): string => {
    switch (explanation.source) {
      case 'ai_hosted': return t('germanDrillAiHosted');
      case 'ai_local': return t('germanDrillAiLocal');
      case 'ai_cache': return t('germanDrillAiCache');
      case 'pack': return t('germanDrillAiPack', { reason: explanation.errorCode ?? 'UNAVAILABLE' });
    }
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
        <Text className="text-text-primary text-center">{error ?? t('germanDrillSignInRequired')}</Text>
      </SafeAreaView>
    );
  }

  if (!challenge) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-bg px-6">
        <Text className="text-text-primary text-center">{t('germanDrillNoDue')}</Text>
        <Button variant="primary" onPress={() => router.push('/(tabs)')} className="mt-4">
          {t('continue')}
        </Button>
      </SafeAreaView>
    );
  }

  const bankTokens = challenge.type === 'word_bank'
    ? [...challenge.targetTokens, ...challenge.distractorTokens]
    : [];

  return (
    <SafeAreaView className="flex-1 bg-surface-bg" edges={['top']}>
      <ScrollView className="flex-1 px-5 py-6" contentContainerStyle={{ gap: 16 }}>
        <View className="flex-row items-center justify-between">
          <Text className="text-text-primary text-2xl font-bold">{t('germanDrillTitle')}</Text>
          <Text className="text-text-secondary text-xs">{t('germanDrillDue')}: {state?.due.length ?? 0}</Text>
        </View>
        <Text className="text-text-secondary text-xs">{t('source')}: {t('germanDrillCommunity')} {packStatus}</Text>
        {state && state.queuedWrites > 0 ? (
          <Text className="text-warning text-xs">
            {t('germanDrillSyncPending', { count: state.queuedWrites })}
          </Text>
        ) : null}

        {challenge.type === 'word_bank' ? (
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

        {challenge.type === 'article_cloze' ? (
          <View className="gap-3">
            <Text className="text-text-primary text-lg">
              {challenge.sentenceBefore} {selectedOption ?? ''} {challenge.sentenceAfter}
            </Text>
            <Text className="text-text-secondary">{challenge.translationEn}</Text>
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

        {challenge.type === 'context_mcq' ? (
          <View className="gap-3">
            <Text className="text-text-primary text-lg">{challenge.contextDe}</Text>
            <Text className="text-text-secondary">{challenge.questionEn}</Text>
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

        {challenge.ttsTextDe ? (
          <Button
            variant="ghost"
            icon="volume-high-outline"
            onPress={() => {
              const accepted = speakText(challenge.ttsTextDe ?? '', {
                language: GERMAN_VOICE,
                onUnavailable: () => setTtsUnavailable(true),
              });
              if (!accepted) setTtsUnavailable(true);
            }}
          >
            {t('germanDrillListen')}
          </Button>
        ) : null}
        {ttsUnavailable ? (
          <Text className="text-text-secondary text-xs">{t('germanDrillTtsUnavailable')}</Text>
        ) : null}

        {result ? (
          <View className="gap-2 rounded-xl border border-surface-border p-4">
            <Text className="text-text-primary font-semibold">
              {result.correct ? t('germanDrillCorrect') : t('germanDrillIncorrect')}
            </Text>
            <Text className="text-text-secondary">{result.note}</Text>
            {aiLoading ? (
              <Text className="text-text-secondary text-xs">{t('germanDrillAiWorking')}</Text>
            ) : null}
            {aiExplanation ? (
              <View className="gap-1 rounded-xl border border-surface-border p-3">
                <Text className="text-text-secondary text-xs">{explanationLabel(aiExplanation)}</Text>
                <Text className="text-text-primary">{aiExplanation.text}</Text>
              </View>
            ) : null}
            <Button
              variant="ghost"
              disabled={aiLoading}
              onPress={() => { void handleAskAi(); }}
            >
              {t('germanDrillAskAi')}
            </Button>
            <Button variant="secondary" onPress={handleExplain}>
              {t('germanDrillExplain')}
            </Button>
            <Button variant="primary" onPress={advance}>
              {t('continue')}
            </Button>
          </View>
        ) : (
          <Button variant="primary" disabled={!answer} onPress={() => { void handleCheck(); }}>
            {t('germanDrillCheck')}
          </Button>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
