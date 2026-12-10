import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  listProjectSubmissions, submitProject, type ProjectSubmission,
} from '../lib/projectSubmissions';
import { t } from '../src/locales';
import { COLORS } from '../src/design/tokens';

interface ProjectSubmissionsProps {
  userId: string | null;
}

/**
 * SWE B6 — learner project submissions + portfolio evidence, governed only.
 *
 * Reads through `listProjectSubmissions` and writes through `submitProject`
 * (both facade-routed through `lib/governedIntelligence.ts`). This component
 * never touches Supabase directly, so the boundary validator stays green.
 * Unauthenticated learners and failures render a visible message instead of
 * an empty list (fail closed, never fail open).
 */
export function ProjectSubmissions({ userId }: ProjectSubmissionsProps) {
  const [submissions, setSubmissions] = useState<ProjectSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [topicId, setTopicId] = useState('');
  const [title, setTitle] = useState('');
  const [reflection, setReflection] = useState('');
  const [artifactUrl, setArtifactUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      setSubmissions(await listProjectSubmissions(userId));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('submissionsLoadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(async () => {
    if (!userId || isSaving) return;
    setIsSaving(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await submitProject({
        userId, topicId, title, reflection, artifactUrl,
      });
      setSubmissions((previous) => {
        const rest = previous.filter((row) => row.id !== saved.id);
        return [saved, ...rest];
      });
      setTopicId('');
      setTitle('');
      setReflection('');
      setArtifactUrl('');
      setNotice(t('submissionSaved'));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('submissionSaveFailed'));
    } finally {
      setIsSaving(false);
    }
  }, [userId, isSaving, topicId, title, reflection, artifactUrl]);

  return (
    <View className="mb-8">
      <View className="flex-row items-center mb-4">
        <Ionicons name="briefcase-outline" size={20} color={COLORS.primary.DEFAULT} />
        <Text className="text-text-primary text-xl font-dmsans-bold ml-2">{t('projectSubmissions')}</Text>
      </View>

      {!userId ? (
        <View className="bg-surface-card p-6 rounded-2xl border border-surface-border items-center">
          <Text className="text-text-secondary text-center font-dmsans">{t('signInToSubmitProjects')}</Text>
        </View>
      ) : (
        <View className="bg-surface-card p-5 rounded-2xl border border-surface-border">
          {isLoading ? (
            <ActivityIndicator color={COLORS.primary.DEFAULT} />
          ) : (
            <>
              {error ? (
                <Text className="text-text-secondary text-sm font-dmsans mb-3">{error}</Text>
              ) : null}
              {notice ? (
                <Text
                  accessibilityRole="alert"
                  className="text-text-primary text-sm font-dmsans-bold mb-3"
                >
                  {notice}
                </Text>
              ) : null}

              {/* Portfolio evidence: governed rows with provenance */}
              <Text className="text-text-secondary text-xs font-dmsans uppercase tracking-wider mb-2">
                {t('portfolioEvidence')}
              </Text>
              {submissions.length === 0 ? (
                <Text className="text-text-secondary text-sm font-dmsans mb-4">{t('noSubmissionsYet')}</Text>
              ) : (
                <View className="mb-4">
                  {submissions.map((item) => (
                    <View
                      key={item.id}
                      accessibilityLabel={`submission-${item.id}`}
                      className="py-3 border-b border-surface-border"
                    >
                      <Text className="text-text-primary font-dmsans-bold text-base">{item.title}</Text>
                      <Text className="text-text-secondary text-xs font-dmsans">
                        {item.topic_id} • {item.status}
                        {item.score != null ? ` • ${item.score}` : ''}
                      </Text>
                      {item.reflection ? (
                        <Text className="text-text-secondary text-sm font-dmsans mt-1" numberOfLines={2}>
                          {item.reflection}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              )}

              {/* Submit form: writes through the governed facade only */}
              <TextInput
                value={topicId}
                onChangeText={setTopicId}
                placeholder={t('submissionTopic')}
                accessibilityLabel={t('submissionTopic')}
                className="bg-surface-subtle rounded-xl px-4 py-3 mb-3 text-text-primary font-dmsans"
              />
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t('submissionTitle')}
                accessibilityLabel={t('submissionTitle')}
                className="bg-surface-subtle rounded-xl px-4 py-3 mb-3 text-text-primary font-dmsans"
              />
              <TextInput
                value={reflection}
                onChangeText={setReflection}
                placeholder={t('submissionReflection')}
                accessibilityLabel={t('submissionReflection')}
                multiline
                className="bg-surface-subtle rounded-xl px-4 py-3 mb-3 text-text-primary font-dmsans"
              />
              <TextInput
                value={artifactUrl}
                onChangeText={setArtifactUrl}
                placeholder={t('submissionArtifact')}
                accessibilityLabel={t('submissionArtifact')}
                className="bg-surface-subtle rounded-xl px-4 py-3 mb-4 text-text-primary font-dmsans"
              />
              <TouchableOpacity
                onPress={onSubmit}
                disabled={isSaving}
                accessibilityRole="button"
                accessibilityLabel={t('submitProject')}
                className="bg-primary rounded-xl px-4 py-3 items-center"
              >
                {isSaving ? (
                  <ActivityIndicator color={COLORS.text.inverse} />
                ) : (
                  <Text className="text-white font-dmsans-bold">{t('submitProject')}</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </View>
  );
}
