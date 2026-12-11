import { t } from '../../src/locales';
import { LEGACY_COLORS } from '../../src/design/legacyPalette';
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CANONICAL_CURRICULUM } from '../../src/knowledge/taxonomies/curriculum';
import { AUTOMOTIVE_SCHOOL_ID, automotiveUnitFor } from '../../src/knowledge/taxonomies/automotive';
import { SWE_SCHOOL_ID, sweUnitFor } from '../../src/knowledge/taxonomies/swe';
import { IMT_SCHOOL_ID, mechatronicsUnitFor } from '../../src/knowledge/taxonomies/mechatronics';
import { PortalHeader } from '../../components/PortalHeader';
import { BlurView } from 'expo-blur';
import { ensureStyleInterop } from '../../lib/nativewindInterop';

ensureStyleInterop(BlurView);

export default function SchoolDetailsScreen() {
  const { schoolId, title } = useLocalSearchParams();
  const router = useRouter();

  const school = CANONICAL_CURRICULUM.UNIVERSITY.schools.find(s => s.id === schoolId);

  if (!school) {
    return (
      <View className="flex-1 bg-legacy-night-canvas items-center justify-center">
        <Text className="text-white">{t('ar')}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-legacy-night-canvas" edges={['top']}>
      <PortalHeader />
      <ScrollView className="flex-1 px-6 pt-6">
        <TouchableOpacity onPress={() => router.back()} className="flex-row items-center mb-6">
          <Ionicons name="arrow-back" size={20} color={LEGACY_COLORS.purple500Bright} />
          <Text className="text-legacy-purple500-bright font-bold font-syne ml-2 uppercase text-xs">{t('nc')}</Text>
        </TouchableOpacity>

        <View className="mb-10">
          <Text className="text-white text-3xl font-bold font-syne mb-2">{title}</Text>
          <Text className="text-legacy-night-text-muted font-dmsans">{t('gq')}</Text>
          {school.id === AUTOMOTIVE_SCHOOL_ID && (
            <View className="mt-3 self-start rounded-full border border-warning/30 bg-warning/10 px-3 py-1">
              <Text className="text-warning text-[10px] font-syne uppercase tracking-widest">
                {t('automotiveDraftBadge')}
              </Text>
            </View>
          )}
          {school.id === SWE_SCHOOL_ID && (
            <View className="mt-3 self-start rounded-full border border-warning/30 bg-warning/10 px-3 py-1">
              <Text className="text-warning text-[10px] font-syne uppercase tracking-widest">
                {t('sweDraftBadge')}
              </Text>
            </View>
          )}
          {school.id === IMT_SCHOOL_ID && (
            <View className="mt-3 self-start rounded-full border border-warning/30 bg-warning/10 px-3 py-1">
              <Text className="text-warning text-[10px] font-syne uppercase tracking-widest">
                {t('imtDraftBadge')}
              </Text>
            </View>
          )}
        </View>

        {school.departments.map((dept) => (
          <View key={dept.id} className="mb-8">
            <Text className="text-legacy-purple500-bright font-bold font-syne text-xs uppercase tracking-widest mb-4">{dept.title}</Text>
            
            {dept.programs.map((prog) => (
              <BlurView key={prog.id} intensity={10} tint="dark" className="rounded-[32px] border border-white/5 overflow-hidden mb-4">
                <View className="p-6">
                  <Text className="text-white font-bold font-syne text-xl mb-4">{prog.title}</Text>
                  
                  {prog.courses.map((course) => (
                    <TouchableOpacity
                      key={course.id}
                      onPress={() => router.push(
                        automotiveUnitFor(course.id) || sweUnitFor(course.id) || mechatronicsUnitFor(course.id)
                          ? {
                              pathname: '/university/[course]/topics',
                              params: { course: course.id, courseTitle: course.title }
                            }
                          : {
                              pathname: '/university/[course]/roadmap',
                              params: { course: course.id, topic: course.title }
                            }
                      )}
                      className="bg-white/5 p-4 rounded-2xl flex-row items-center justify-between mb-2"
                    >
                      <View className="flex-row items-center flex-1">
                        <View className="w-8 h-8 rounded-lg bg-legacy-purple500-bright/20 items-center justify-center mr-3">
                          <Ionicons name="book" size={14} color={LEGACY_COLORS.purple500Bright} />
                        </View>
                        <Text className="text-legacy-slate200 font-dmsans font-bold flex-1">{course.title}</Text>
                      </View>
                      <Ionicons name="play-circle" size={24} color={LEGACY_COLORS.purple500Bright} />
                    </TouchableOpacity>
                  ))}
                </View>
              </BlurView>
            ))}
          </View>
        ))}
        
        <View className="h-20" />
      </ScrollView>
    </SafeAreaView>
  );
}
