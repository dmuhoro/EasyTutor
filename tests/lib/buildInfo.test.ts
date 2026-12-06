import { describe, it, expect } from 'vitest';
import { getBuildStamp } from '../../lib/buildInfo';
import pkg from '../../package.json';

// The Settings footer must name the real build (version + commit + date) so a
// stale deploy is obvious on-device. The values come from the generated
// `constants/buildInfo.ts`, never from a hardcoded string.
describe('build stamp (Sprint 110)', () => {
  it('names the packaged version, a commit sha and a build date', () => {
    const stamp = getBuildStamp();
    expect(stamp.version).toBe(pkg.version);
    expect(stamp.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(stamp.sha).toMatch(/^[0-9a-f]{7}$|^local$/);
    expect(stamp.builtAt).toMatch(/^\d{4}-\d{2}-\d{2}$|^unknown$/);
  });

  it('fails closed on empty values instead of rendering blanks', () => {
    const stamp = getBuildStamp();
    for (const value of Object.values(stamp)) {
      expect(typeof value).toBe('string');
      expect(value.length).toBeGreaterThan(0);
    }
  });
});
