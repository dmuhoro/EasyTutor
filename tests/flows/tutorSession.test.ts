// C13 — Socratic tutoring strategy must reach the real tutor rail.
//
// This is a wiring gate, not a pedagogy claim. It reads the two shipped tutor
// surfaces and the prompt builder, then proves the real screen passes the
// selected strategy into the same prompt that askTutor sends. Network and
// provider behaviour belong to the existing AI-rail tests; this file only
// guards the C13 boundary the register names.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildSystemPrompt } from '../../services/systemPrompts';

const screenSource = (relative: string): string =>
  readFileSync(resolve(process.cwd(), relative), 'utf8');

describe('C13 Socratic tutoring strategy — real wiring', () => {
  it('the Teach & Quiz mode on the live study screen selects the Socratic directive', () => {
    const source = screenSource('screens/tabs/study.tsx');
    expect(source).toMatch(/isSocratic:\s*mode === 'Teach & Quiz'/);
    expect(source).toMatch(/askTutor\(sysPrompt/);
  });

  it('the tutor session screen does not hard-disable Socratic guidance', () => {
    const source = screenSource('screens/tutor/session.tsx');
    expect(source).not.toMatch(/isSocratic:\s*false/);
    expect(source).toMatch(/isSocratic:\s*socraticMode/);
    expect(source).toMatch(/setSocraticMode/);
  });

  it('emits the Socratic directive only when the strategy is selected', () => {
    const withSocratic = buildSystemPrompt({ mode: 'high_school', isSocratic: true });
    const without = buildSystemPrompt({ mode: 'high_school', isSocratic: false });
    expect(withSocratic).toContain('SOCRATIC TEACHING METHOD');
    expect(without).not.toContain('SOCRATIC TEACHING METHOD');
  });
});
