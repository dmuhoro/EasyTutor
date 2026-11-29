import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

type CoverageStatus = 'WIRED-LIVE' | 'WIRED-PARTIAL' | 'UNWIRED' | 'DEAD';

interface Manifest {
  screens: Array<{ slug: string }>;
}

interface CoverageEntry {
  slug: string;
  status: CoverageStatus;
  target: string | null;
  note: string;
}

interface CoverageLedger {
  schemaVersion: number;
  source: string;
  statuses: CoverageStatus[];
  screens: CoverageEntry[];
}

const fromRoot = (file: string): string => path.resolve(process.cwd(), file);
const readJson = (file: string): unknown =>
  JSON.parse(fs.readFileSync(fromRoot(file), 'utf8')) as unknown;

const manifest = readJson('docs/design/stitch/manifest.json') as Manifest;
const ledger = readJson('docs/design/stitch/coverage.json') as CoverageLedger;
const manifestSlugs = manifest.screens.map((screen) => screen.slug);
const entries = ledger.screens;
const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));

const productFile = (target: string): string => {
  const normalised = path.posix.normalize(target);
  expect(path.isAbsolute(target)).toBe(false);
  expect(target.split('/')).not.toContain('..');
  expect(normalised.startsWith('/')).toBe(false);
  return fromRoot(target);
};

describe('Stitch coverage ledger — honest status, no false gate', () => {
  it('covers every manifest screen exactly once', () => {
    expect(manifestSlugs).toHaveLength(35);
    expect(new Set(manifestSlugs).size).toBe(manifestSlugs.length);
    expect(entries).toHaveLength(manifestSlugs.length);
    for (const slug of manifestSlugs) {
      expect(bySlug.has(slug), `missing coverage entry for ${slug}`).toBe(true);
    }
    expect(new Set(entries.map((entry) => entry.slug)).size).toBe(entries.length);
  });

  it('allows only declared statuses and requires an honest note', () => {
    expect(ledger.schemaVersion).toBe(1);
    expect(ledger.source).toBe('docs/design/stitch/manifest.json');
    expect(ledger.statuses).toEqual([
      'WIRED-LIVE',
      'WIRED-PARTIAL',
      'UNWIRED',
      'DEAD',
    ]);
    for (const entry of entries) {
      expect(ledger.statuses).toContain(entry.status);
      expect(entry.note.trim().length).toBeGreaterThan(0);
    }
  });

  it('maps wired designs only to existing product files', () => {
    for (const entry of entries) {
      if (entry.status !== 'WIRED-LIVE' && entry.status !== 'WIRED-PARTIAL') continue;
      expect(typeof entry.target, `${entry.slug} needs a target`).toBe('string');
      const file = productFile(entry.target as string);
      expect(fs.existsSync(file), `${entry.slug} target missing: ${entry.target}`).toBe(true);
      expect(fs.statSync(file).isFile()).toBe(true);
    }
  });

  it('refuses targets in archive or in the design reference tree', () => {
    for (const entry of entries) {
      if (entry.target === null) continue;
      const segments = path.posix.normalize(entry.target).split('/');
      expect(segments, `${entry.slug} points into archive`).not.toContain('archive');
      expect(segments.slice(0, 3)).not.toEqual(['docs', 'design', 'stitch']);
      expect(segments[0]).not.toBe('tests');
    }
  });

  it('requires unwired and dead designs to name no live target', () => {
    for (const entry of entries) {
      if (entry.status !== 'UNWIRED' && entry.status !== 'DEAD') continue;
      expect(entry.target, `${entry.slug} must not claim a live target`).toBeNull();
    }
  });
});
