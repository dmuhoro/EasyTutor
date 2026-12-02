import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();

describe('canonical Phase 2 screen route owners', () => {
  it.each([
    ['app/settings.tsx', "import('../screens/settings/index')"],
    ['app/(tabs)/library.tsx', "import('../../screens/tabs/library')"],
    ['app/(tabs)/progress.tsx', "import('../../screens/tabs/progress')"],
    ['app/setup-wizard/index.tsx', "import('../../screens/setup-wizard/index')"],
    ['app/practice/index.tsx', "import('../../screens/practice/index')"],
    ['app/tutor/session.tsx', "import('../../screens/tutor/session')"],
  ])('%s lazy-loads its canonical screen', (route, importPath) => {
    expect(fs.readFileSync(path.join(root, route), 'utf8')).toContain(importPath);
  });

  it('keeps the superseded duplicates archived and unreachable from app routes', () => {
    const archived = [
      'archive/screens/settings.tsx',
      'archive/screens/tabs/settings.tsx',
      'archive/screens/library/index.tsx',
      'archive/screens/progress/index.tsx',
      'archive/screens/setup/index.tsx',
    ];
    for (const file of archived) expect(fs.existsSync(path.join(root, file))).toBe(true);

    const routes = [
      'app/settings.tsx',
      'app/(tabs)/library.tsx',
      'app/(tabs)/progress.tsx',
      'app/setup-wizard/index.tsx',
    ];
    for (const route of routes) {
      const body = fs.readFileSync(path.join(root, route), 'utf8');
      expect(body).not.toMatch(/archive\/screens\/(?:settings|tabs\/settings|library|progress|setup)/);
    }
  });
});
