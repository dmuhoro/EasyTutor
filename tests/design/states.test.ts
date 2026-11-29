// C37 — every state-bearing Stitch reference must resolve to a REAL handler in
// a shipped screen file. This is a source-level coverage gate: it fails when a
// handler is removed from the real surface, but it does not claim behavioural
// or pixel parity. The behaviour proof for the tutor states lives in the real
// route tests (tests/screens/phase2-tutor-session.test.tsx).
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

interface CoverageEntry {
  slug: string;
  status: string;
  target: string | null;
  note: string;
}

interface CoverageLedger {
  screens: CoverageEntry[];
}

interface HandlerCheck {
  file: string;
  tokens: string[];
}

const fromRoot = (file: string): string => path.resolve(process.cwd(), file);
const ledger = JSON.parse(
  fs.readFileSync(fromRoot('docs/design/stitch/coverage.json'), 'utf8'),
) as CoverageLedger;

// Each state reference names the ledger target plus the shipped file(s) that
// actually render the state and the exact tokens that must survive. A missing
// token means the state silently disappeared from the real path.
const STATE_CHECKS: Record<string, HandlerCheck[]> = {
  'state-offline-banner': [
    { file: 'app/_layout.tsx', tokens: ['{isOfflineMode && (', '<Ionicons name="cloud-offline"'] },
    { file: 'screens/tutor/session.tsx', tokens: ['{!isConnected && (', "t('troubleConnecting')"] },
  ],
  'state-connection-error': [
    { file: 'app/_layout.tsx', tokens: ['{session?.user?.id && profileError && (', "t('retry')"] },
  ],
  'state-not-in-your-notes': [
    { file: 'screens/tutor/session.tsx', tokens: ['{noSources && (', "t('notInNotesYet')"] },
  ],
  'state-tutor-limit-reached': [
    { file: 'screens/tutor/session.tsx', tokens: ['{limitReached && (', "t('dailyLimitReached')"] },
  ],
  'today-empty-state': [
    { file: 'screens/tabs/index.tsx', tokens: ['{nextRoadmap ? (', "t('welcomeToEasyTutor')"] },
  ],
  library: [
    { file: 'app/(tabs)/library.tsx', tokens: ["import('../../screens/tabs/library')", '<Suspense fallback={<RouteFallback />}>'] },
    { file: 'screens/tabs/library.tsx', tokens: ['filteredDocuments.length === 0 ? (', "t('noMaterialsYet')"] },
  ],
  'library-importing-state': [
    { file: 'screens/tabs/library.tsx', tokens: ['importing && progress.total > 0 && (', "t('importProgress'"] },
  ],
  'library-import-notes-modal': [
    { file: 'screens/tabs/library.tsx', tokens: ['{sheetOpen && (', 'setSheetOpen(false)'] },
  ],
  'practice-quiz-question-3': [
    { file: 'screens/practice/index.tsx', tokens: ['questionData && (', '<QuizOption'] },
  ],
};

const TARGETS: Record<string, string> = {
  'state-offline-banner': 'app/_layout.tsx',
  'state-connection-error': 'app/_layout.tsx',
  'state-not-in-your-notes': 'screens/tutor/session.tsx',
  'state-tutor-limit-reached': 'screens/tutor/session.tsx',
  'today-empty-state': 'screens/tabs/index.tsx',
  library: 'app/(tabs)/library.tsx',
  'library-importing-state': 'screens/tabs/library.tsx',
  'library-import-notes-modal': 'screens/tabs/library.tsx',
  'practice-quiz-question-3': 'screens/practice/index.tsx',
};

const stateEntries = ledger.screens.filter((entry) => entry.slug in STATE_CHECKS);

describe('C37 state coverage — real handlers, no silent drop', () => {
  it('declares a handler for every state-bearing reference', () => {
    const declared = Object.keys(STATE_CHECKS).sort();
    const mapped = stateEntries.map((entry) => entry.slug).sort();
    expect(mapped).toEqual(declared);
    expect(declared.length).toBe(9);
  });

  it('every state entry is wired live and keeps an honest note', () => {
    for (const entry of stateEntries) {
      expect(entry.status, `${entry.slug} must be WIRED-LIVE`).toBe('WIRED-LIVE');
      expect(entry.note.trim().length).toBeGreaterThan(0);
    }
  });

  it('renders each state in tracked, non-archived product files', () => {
    for (const entry of stateEntries) {
      expect(entry.target, `${entry.slug} ledger target drifted`).toBe(TARGETS[entry.slug]);
      const target = entry.target as string;
      expect(path.isAbsolute(target)).toBe(false);
      expect(target.split('/')).not.toContain('..');
      const segments = path.posix.normalize(target).split('/');
      expect(segments, `${entry.slug} points into archive`).not.toContain('archive');
      expect(segments.slice(0, 3)).not.toEqual(['docs', 'design', 'stitch']);
      expect(segments[0]).not.toBe('tests');
      expect(fs.existsSync(fromRoot(target)), `${entry.slug} target missing`).toBe(true);

      for (const check of STATE_CHECKS[entry.slug]) {
        expect(fs.existsSync(fromRoot(check.file)), `${entry.slug} handler missing`).toBe(true);
        const source = fs.readFileSync(fromRoot(check.file), 'utf8');
        for (const token of check.tokens) {
          expect(source.includes(token), `${entry.slug}: missing "${token}" in ${check.file}`).toBe(true);
        }
      }
    }
  });

  it('does not accept an unknown state reference as covered', () => {
    // Red-control logic: an undeclared slug can never silently pass the gate.
    const injected = [...stateEntries, {
      slug: 'state-injected-unknown',
      status: 'WIRED-LIVE',
      target: 'screens/tutor/session.tsx',
      note: 'fixture only',
    }];
    const unknown = injected.filter((entry) => !(entry.slug in STATE_CHECKS));
    expect(unknown.map((entry) => entry.slug)).toEqual(['state-injected-unknown']);
  });
});
