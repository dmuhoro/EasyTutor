import { t } from '../../../src/locales';
import { LEGACY_COLORS } from '../../../src/design/legacyPalette';
import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TopicList, type TopicData } from '../../../components/TopicList';
import { useRoadmapStore } from '../../../store/roadmapStore';
import * as Haptics from '../../../lib/haptics';
import { automotiveTopics, automotiveUnitFor } from '../../../src/knowledge/taxonomies/automotive';
import { sweTopics, sweUnitFor } from '../../../src/knowledge/taxonomies/swe';
import { mechatronicsTopics, mechatronicsUnitFor } from '../../../src/knowledge/taxonomies/mechatronics';

/**
 * University module (topic) picker.
 *
 * The automotive and SWE modules are a fixed structure: their topic ids are
 * derived offline with the same stable-UUID function that seeds
 * `public.topics`, so a picked module carries a real `topicId` all the way
 * to the quiz write. No DB round-trip is required to render the list, and no
 * copyrighted text is read. Courses outside both schools render the empty
 * state; both schools are fail-closed downstream (the write path rejects an
 * unseeded `topic_id`).
 */
export default function UniversityCourseTopics() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setTopicId } = useRoadmapStore();

  const course = typeof params.course === 'string' ? params.course : '';
  const courseTitle =
    typeof params.courseTitle === 'string'
      ? params.courseTitle
      : (automotiveUnitFor(course)?.title ?? sweUnitFor(course)?.title ?? mechatronicsUnitFor(course)?.title ?? '');

  // Sprint 114 (B5): automotive and SWE resolvers are disjoint by subject-id
  // prefix (`UNI-AUTO-*` vs `UNI-SWE-*`), so concatenation serves both
  // schools without a branch that could silently drop one. Sprint C extends
  // the same rule to mechatronics (`UNI-IMT-*`): three disjoint resolvers,
  // concatenated, still no branch. Only taxonomy + UI imports here — no
  // engine, no DB — so this picker stays lazy-loadable.
  const topics = useMemo<TopicData[]>(
    () =>
      [...automotiveTopics(course), ...sweTopics(course), ...mechatronicsTopics(course)].map((topic) => ({
        id: topic.id,
        subject_id: topic.subject_id,
        title: topic.title,
        sort_order: topic.sort_order,
      })),
    [course],
  );

  const handleTopicPress = (topic: TopicData) => {
    Haptics.impactAsync('light');
    setTopicId(topic.id);
    router.push({
      pathname: '/university/[course]/roadmap',
      params: { course, topic: topic.title, topicId: topic.id, courseTitle },
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-legacy-night-canvas" edges={['top']}>
      <View className="px-5 py-6 border-b border-legacy-night-border flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <TouchableOpacity onPress={() => router.back()} className="mr-3">
            <Ionicons name="arrow-back" size={24} color={LEGACY_COLORS.purple500Bright} />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-white text-xl font-bold font-syne" numberOfLines={1}>
              {courseTitle || t('am')}
            </Text>
            <Text className="text-legacy-purple500-bright font-bold font-syne text-[10px] uppercase tracking-widest mt-0.5">
              {t('by')}
            </Text>
            {automotiveUnitFor(course) && (
              <Text className="text-warning text-[9px] font-syne uppercase tracking-widest mt-1">
                {t('automotiveDraftBadge')}
              </Text>
            )}
            {sweUnitFor(course) && (
              <Text className="text-warning text-[9px] font-syne uppercase tracking-widest mt-1">
                {t('sweDraftBadge')}
              </Text>
            )}
            {mechatronicsUnitFor(course) && (
              <Text className="text-warning text-[9px] font-syne uppercase tracking-widest mt-1">
                {t('imtDraftBadge')}
              </Text>
            )}
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingTop: 24, paddingBottom: 40 }}
      >
        {topics.length === 0 ? (
          <View className="items-center justify-center py-20">
            <Ionicons name="documents-outline" size={64} color={LEGACY_COLORS.nightBorder} />
            <Text className="text-white font-bold font-syne text-lg mt-4">{t('ka')}</Text>
            <Text className="text-legacy-night-text-muted text-center mt-2 font-dmsans">
              {t('bp')}
            </Text>
          </View>
        ) : (
          <>
            <Text className="text-legacy-purple500-bright font-bold font-syne text-xs uppercase tracking-widest mb-4">
              {t('am')}
            </Text>
            <TopicList topics={topics} onPress={handleTopicPress} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
