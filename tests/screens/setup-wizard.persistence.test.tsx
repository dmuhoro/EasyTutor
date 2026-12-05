import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { describe, expect, it, vi } from 'vitest';
import { t } from '../../src/locales';

const fx = vi.hoisted(() => ({
  setLearningMode: vi.fn(),
  setOnboardingComplete: vi.fn(),
  setSetupGoal: vi.fn(),
  setLowDataMode: vi.fn(),
  governedWrite: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useLocalSearchParams: () => ({ level: 'high_school' }),
}));
vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'learner-1' } }),
}));
vi.mock('../../store/roadmapStore', () => ({
  useRoadmapStore: () => ({
    setLearningMode: fx.setLearningMode,
    setOnboardingComplete: fx.setOnboardingComplete,
    setSetupGoal: fx.setSetupGoal,
  }),
  portalFromMode: () => 'high_school',
}));
vi.mock('../../store/settingsStore', () => ({
  useSettingsStore: () => ({ setLowDataMode: fx.setLowDataMode }),
}));
vi.mock('../../src/infrastructure/database', () => ({
  Database: {
    getAuthenticatedUser: vi.fn().mockResolvedValue({ id: 'learner-1', email: 'learner@example.test' }),
    governedWrite: fx.governedWrite,
  },
}));
vi.mock('../../lib/haptics', () => ({ notificationAsync: vi.fn() }));
vi.mock('../../lib/analytics', () => ({ track: vi.fn() }));
vi.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => React.createElement('LinearGradient', null, children),
}));

import SetupWizard, { isValidIsoDate, resolveSetupLearningMode } from '../../screens/setup-wizard';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function textOf(node: TestRenderer.ReactTestInstance): string {
  return node.findAll((child) => String(child.type) === 'Text')
    .flatMap((textNode) => {
      const children = textNode.props.children;
      return Array.isArray(children) ? children : [children];
    })
    .filter((child): child is string | number => typeof child === 'string' || typeof child === 'number')
    .join(' ');
}

function touchableWithText(tree: TestRenderer.ReactTestRenderer, text: string) {
  return tree.root.findAll((node) => String(node.type) === 'TouchableOpacity')
    .find((node) => textOf(node).includes(text));
}

async function press(tree: TestRenderer.ReactTestRenderer, text: string): Promise<void> {
  const button = touchableWithText(tree, text);
  if (!button) throw new Error(`Could not find setup action: ${text}`);
  await act(async () => { await button.props.onPress(); });
}

describe('live setup wizard persistence', () => {
  it('persists the learner goal after completing the routed wizard', async () => {
    fx.setLearningMode.mockClear();
    fx.setOnboardingComplete.mockClear();
    fx.setSetupGoal.mockClear();
    fx.governedWrite.mockClear().mockResolvedValue(undefined);

    let tree: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => { tree = TestRenderer.create(React.createElement(SetupWizard)); });
    if (!tree) throw new Error('Setup wizard did not render');

    await press(tree, 'Kenya');
    await press(tree, t('continue'));
    await press(tree, t('continue'));
    await press(tree, t('cd'));
    await press(tree, t('continue'));

    const fields = tree.root.findAll((node) => String(node.type) === 'TextInput');
    expect(fields.length).toBeGreaterThanOrEqual(2);
    await act(async () => {
      fields[0].props.onChangeText('Pass mathematics');
      fields[1].props.onChangeText('2027-11-01');
    });
    await press(tree, t('continue'));
    await press(tree, t('continue'));
    await press(tree, t('continue'));
    await press(tree, t('continue'));
    await press(tree, t('startLearning'));

    expect(fx.governedWrite).toHaveBeenCalledWith('profiles', expect.objectContaining({
      learning_goal: 'Pass mathematics',
      exam_date: '2027-11-01',
    }), expect.any(Object));
    expect(fx.setSetupGoal).toHaveBeenCalledWith('Pass mathematics');
    expect(fx.setOnboardingComplete).toHaveBeenCalledWith(true);
  });

  it('maps tvet to high_school learning_mode and validates YYYY-MM-DD exam dates', () => {
    expect(resolveSetupLearningMode('tvet')).toBe('high_school');
    expect(resolveSetupLearningMode('high_school')).toBe('high_school');
    expect(resolveSetupLearningMode('university')).toBe('university');
    expect(resolveSetupLearningMode('self_directed')).toBe('self_directed');

    expect(isValidIsoDate('2026-12-31')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('December 2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });
});
