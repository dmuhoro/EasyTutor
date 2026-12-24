import { t } from '../../../src/locales';
import { LEGACY_COLORS } from '../../../src/design/legacyPalette';
import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { RoadmapView } from "../../../components/RoadmapView";
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRoadmapStore, portalFromMode } from "../../../store/roadmapStore";
import { generateStudyRoadmap } from "../../../lib/api";
import { trackEvent } from "../../../lib/analytics";
import * as Haptics from '../../../lib/haptics';
import { FeedbackModal } from "../../../components/FeedbackModal";

export default function UniversityRoadmap() {
  const router = useRouter();
  const { course, topic, topicId: routeTopicId } = useLocalSearchParams();
  const { roadmaps, addRoadmap, checkedTasks, toggleTask, saveRoadmap, userId, learningMode } = useRoadmapStore();
  
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusIndex, setStatusIndex] = useState(0);
  const statusMessages = ["Analyzing your goal...", "Building learning path...", "Structuring roadmap..."];
  const [showFeedback, setShowFeedback] = useState(false);
  const [isFocused, setIsFocused] = useState(true);
  const [startTime] = useState(Date.now());
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A delayed roadmap feedback prompt must never outlive this screen or cover
  // a route the learner navigated to (e.g. the quiz tab opened within 4s of
  // generation). On web the react-native Modal renders a global dialog, so an
  // unfocused roadmap would otherwise intercept quiz pointer events.
  useFocusEffect(useCallback(() => {
    setIsFocused(true);
    return () => {
      setIsFocused(false);
      setShowFeedback(false);
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    };
  }, []));

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (loading) {
      interval = setInterval(() => {
        setStatusIndex((prev) => (prev + 1) % statusMessages.length);
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    return () => {
      const duration = Math.floor((Date.now() - startTime) / 1000);
      if (userId) {
        trackEvent('time_spent', {
          user_id: userId,
          learning_mode: learningMode,
          screen: 'roadmap_university',
          duration,
          topic
        });
      }
    };
  }, []);

  // Check if we already have a roadmap for this topic
  const existingRoadmap = roadmaps.find(r => r.topic === topic);

  const performGeneration = async () => {
    if (!topic || typeof topic !== 'string') return;
    
    setLoading(true);
    setError(null);
    const generationStartedAt = Date.now();
    try {
      // Carry the real topic id resolved by the module picker so the roadmap,
      // quiz and write path all speak about the same canonical topic row.
      const res = await generateStudyRoadmap(
        topic,
        typeof course === 'string' ? course : undefined,
        typeof routeTopicId === 'string' ? routeTopicId : undefined,
        userId ?? undefined,
        2,
        { context: 'university' },
      );
      if (res.success && res.data) {
        const newRoadmap = {
          id: Date.now().toString(),
          topic: topic,
          subjectId: typeof course === 'string' ? course : undefined,
          title: res.data.title,
          days: res.data.days,
          createdAt: new Date().toISOString(),
          learningMode: 'university' as const
        };
        addRoadmap(newRoadmap);
        // Auto-save on generation
        saveRoadmap(newRoadmap, 'university');
        if (userId) {
          trackEvent('roadmap_generated', {
            user_id: userId,
            learning_mode: learningMode,
            topic,
            title: res.data.title,
            subjectId: course,
            duration_ms: Date.now() - generationStartedAt,
            source: 'university_roadmap',
          });
        }
        feedbackTimer.current = setTimeout(() => setShowFeedback(true), 4000);
      } else {
        setError(res.error || "Failed to generate roadmap.");
      }
    } catch (err) {
      console.error('Generation Error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!existingRoadmap && topic) {
      performGeneration();
    }
  }, [topic]);

  const handleToggle = (day: number, task: string) => {
    if (!existingRoadmap) return;
    Haptics.impactAsync('light');
    toggleTask(existingRoadmap.id, day, task);
  };

  return (
    <SafeAreaView className="flex-1 bg-legacy-night-canvas" edges={['top']}>
      <View className="px-5 py-6 border-b border-legacy-night-border flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <TouchableOpacity onPress={() => router.back()} className="mr-3">
             <Ionicons name="arrow-back" size={24} color={LEGACY_COLORS.purple500Bright} />
          </TouchableOpacity>
          <View className="flex-1">
             <Text className="text-legacy-purple500-bright font-bold font-syne text-[10px] uppercase tracking-widest mb-1">{t('ef')}</Text>
             <Text className="text-white text-xl font-bold font-syne" numberOfLines={1}>{topic || 'Roadmap'}</Text>
          </View>
        </View>
        <View className="flex-row">
          <TouchableOpacity 
            onPress={() => router.push({
              pathname: '/university/[course]/quiz',
              params: {
                course,
                topic,
                topicId: typeof routeTopicId === 'string' ? routeTopicId : undefined,
              },
            })}
            className="bg-legacy-purple500-bright/10 px-4 py-2 rounded-xl border border-legacy-purple500-bright/20"
          >
            <Text className="text-legacy-purple500-bright font-bold font-syne text-xs">{t('or')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1 px-5 pt-8">
        {loading ? (
          <View className="flex-1 px-2">
            <View className="items-center justify-center mb-12 mt-10">
              <View className="w-20 h-20 bg-legacy-purple500-bright/10 rounded-full items-center justify-center mb-6">
                 <ActivityIndicator size="large" color={LEGACY_COLORS.purple500Bright} />
              </View>
              <Text className="text-white text-2xl font-bold font-syne text-center mb-2">
                {statusMessages[statusIndex]}
              </Text>
              <Text className="text-legacy-night-text-muted text-center font-dmsans">
                {t('mo')}{topic}"
              </Text>
            </View>

            {/* Skeleton blocks */}
            {[1, 2, 3].map(i => (
              <View key={i} className="bg-legacy-night-surface rounded-[28px] p-6 mb-4 border border-legacy-night-border opacity-50">
                <View className="flex-row items-center mb-4">
                  <View className="w-10 h-10 bg-legacy-night-border rounded-xl mr-3" />
                  <View className="h-6 bg-legacy-night-border rounded-lg w-1/2" />
                </View>
                <View className="h-4 bg-legacy-night-border rounded w-full mb-3" />
                <View className="h-4 bg-legacy-night-border rounded w-3/4" />
              </View>
            ))}
          </View>
        ) : error ? (
          <View className="flex-1 items-center justify-center px-10">
            <View className="w-20 h-20 bg-legacy-red500/10 rounded-full items-center justify-center mb-6">
               <Ionicons name="alert-circle" size={40} color={LEGACY_COLORS.red500} />
            </View>
            <Text className="text-white text-xl font-bold font-syne text-center mb-2">{t('gx')}</Text>
            <Text className="text-legacy-night-text-muted text-center font-dmsans mb-8">
              {t('ma')}
            </Text>
            <TouchableOpacity 
              onPress={() => performGeneration()}
              className="bg-legacy-purple500-bright px-8 py-4 rounded-2xl shadow-lg shadow-legacy-purple500-bright/20"
            >
              <Text className="text-white font-bold font-syne">{t('ox')}</Text>
            </TouchableOpacity>
          </View>
        ) : existingRoadmap ? (
          <RoadmapView 
            roadmap={existingRoadmap} 
            checkedTasks={checkedTasks[existingRoadmap.id] || {}} 
            onToggleTask={handleToggle}
          />
        ) : null}
      </View>
      <FeedbackModal
        isVisible={showFeedback && isFocused}
        onClose={() => setShowFeedback(false)}
        source="roadmap_generation_university"
        topic={typeof topic === 'string' ? topic : undefined}
        contentType="roadmap"
        portalType={portalFromMode(learningMode || 'university')}
      />
    </SafeAreaView>
  );
}
