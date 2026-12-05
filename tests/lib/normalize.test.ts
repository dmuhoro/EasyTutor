import { describe, expect, it } from 'vitest';
import { normalizeProfile } from '../../lib/normalize';

describe('normalizeProfile', () => {
  it('preserves an explicit false onboarding flag (fail closed)', () => {
    const profile = normalizeProfile({
      id: 'u1',
      email: 'learner@example.test',
      onboarding_complete: false,
      learning_mode: null,
      is_beta_user: false,
    });

    expect(profile.onboarding_complete).toBe(false);
    expect(profile.is_beta_user).toBe(false);
  });

  it('preserves an explicit true onboarding flag', () => {
    const profile = normalizeProfile({ onboarding_complete: true, is_beta_user: true });
    expect(profile.onboarding_complete).toBe(true);
    expect(profile.is_beta_user).toBe(true);
  });

  it('fails closed for missing, null or non-boolean flags', () => {
    for (const value of [undefined, null, 'false', 'true', 0, 1, {}]) {
      const profile = normalizeProfile({ onboarding_complete: value, is_beta_user: value });
      expect(profile.onboarding_complete).toBe(false);
      expect(profile.is_beta_user).toBe(false);
    }
  });

  it('normalizes known learning modes and rejects unknown ones', () => {
    expect(normalizeProfile({ learning_mode: 'high_school' }).learning_mode).toBe('high_school');
    expect(normalizeProfile({ learning_mode: 'university' }).learning_mode).toBe('university');
    expect(normalizeProfile({ learning_mode: 'self_directed' }).learning_mode).toBe('self_directed');
    expect(normalizeProfile({ learning_mode: null }).learning_mode).toBe('unknown');
    expect(normalizeProfile({ learning_mode: 'tvet' }).learning_mode).toBe('unknown');
  });
});
