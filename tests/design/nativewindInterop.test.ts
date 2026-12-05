import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { cssInterop } from 'nativewind';
import { ensureStyleInterop } from '../../lib/nativewindInterop';

const FULLSCREEN_GRADIENT_FILES = [
  'screens/auth/login.tsx',
  'screens/auth/update-password.tsx',
  'screens/onboarding.tsx',
  'screens/setup-wizard/index.tsx',
  'components/GlobalErrorBoundary.tsx',
];

describe('nativewind third-party style interop', () => {
  it('registers className -> style mapping for native components', () => {
    const Dummy = () => null;
    const returned = ensureStyleInterop(Dummy);
    expect(returned).toBe(Dummy);
    expect(vi.mocked(cssInterop)).toHaveBeenCalledWith(Dummy, { className: 'style' });
  });

  it('guards every full-screen LinearGradient against 0-height native collapse', () => {
    for (const rel of FULLSCREEN_GRADIENT_FILES) {
      const source = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
      expect(source).toContain('ensureStyleInterop(LinearGradient)');
      expect(source).toMatch(/<LinearGradient[\s\S]*?style=\{\{\s*flex:\s*1\s*\}\}/);
    }
  });
});
