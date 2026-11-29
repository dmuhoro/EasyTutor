/**
 * Check Your Email — Stitch `check-your-email` reference, wired to the real
 * sign-up confirmation path. This screen states what the app actually did
 * (a confirmation email was requested); it does not claim the address was
 * verified or that a session exists.
 */
import { t } from '../../src/locales';
import React from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Button } from '../../components/ui/Button';
import { COLORS } from '../../src/design/tokens';

export default function CheckEmailScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-surface-bg" edges={['top']}>
      <View className="flex-1 items-center justify-center px-6">
        <View
          accessible
          accessibilityLabel={t('hc')}
          className="h-16 w-16 items-center justify-center rounded-full bg-brand-100"
        >
          <Ionicons name="mail-outline" size={30} color={COLORS.primary.DEFAULT} />
        </View>
        <Text
          accessibilityRole="header"
          className="mt-6 text-center text-[28px] font-dmsans-bold leading-tight text-text-primary"
        >
          {t('hc')}
        </Text>
        <Text className="mt-3 text-center text-sm leading-6 text-text-secondary">
          {t('bi')}
        </Text>
        <Button
          className="mt-8 w-full"
          onPress={() => router.replace('/login')}
          accessibilityLabel={t('back')}
        >
          {t('back')}
        </Button>
      </View>
    </SafeAreaView>
  );
}
