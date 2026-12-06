import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

// The Settings footer must render the generated build stamp on the REAL
// screen, so a build that drops the footer fails this test.
vi.mock('expo-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useLocalSearchParams: () => ({}),
  usePathname: () => '/settings',
}));

vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: { email: 'wanjiru@example.test' }, signOut: vi.fn() }),
}));

vi.mock('../../store/progressStore', () => ({
  useProgressStore: () => ({ studyStreak: 3, xpTotal: 120, getLevel: () => 'Beginner' }),
}));

vi.mock('../../store/settingsStore', () => ({
  useSettingsStore: () => ({
    theme: 'dark',
    lowDataMode: false,
    setTheme: vi.fn(),
    setLowDataMode: vi.fn(),
    useLocalLLM: false,
    setUseLocalLLM: vi.fn(),
    ollamaUrl: '',
    setOllamaUrl: vi.fn(),
    ollamaChatModel: '',
    setOllamaChatModel: vi.fn(),
    ollamaEmbeddingModel: '',
    setOllamaEmbeddingModel: vi.fn(),
  }),
}));

vi.mock('../../store/roadmapStore', () => ({
  useRoadmapStore: () => ({ learningMode: 'high_school', setLearningMode: vi.fn() }),
}));

vi.mock('../../lib/ollamaModels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/ollamaModels')>();
  return {
    ...actual,
    checkOllamaModelAvailability: vi.fn(async () => ({
      reasoning: 'available',
      agent: 'unknown',
      coding: 'unknown',
      embedding: 'not_pulled',
    })),
  };
});

vi.mock('../../components/ui/PortalSwitcher', () => ({
  PortalSwitcher: () => React.createElement('PortalSwitcherMarker'),
}));

const preloadedScreen = await import('../../screens/settings/index');
void preloadedScreen;

import SettingsRoute from '../../app/settings';
import { getBuildStamp } from '../../lib/buildInfo';
import { t } from '../../src/locales';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function allText(tree: TestRenderer.ReactTestRenderer): string {
  return JSON.stringify(tree.toJSON());
}

describe('Settings build stamp (Sprint 110)', () => {
  it('renders the generated build stamp from the locale string', async () => {
    const stamp = getBuildStamp();
    const expected = t('buildStamp', {
      version: stamp.version,
      sha: stamp.sha,
      date: stamp.builtAt,
    });

    let tree: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      tree = TestRenderer.create(
        <React.Suspense fallback={null}>
          <SettingsRoute />
        </React.Suspense>,
      );
    });

    expect(tree).toBeDefined();
    expect(allText(tree!)).toContain(expected);
    expect(allText(tree!)).toContain(stamp.sha);
  });
});
