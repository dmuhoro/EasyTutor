import { afterEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const gate = path.resolve(__dirname, '../../scripts/design/check-no-raw-hex.mjs');
let workspace: string | undefined;

function createWorkspace(): string {
  workspace = mkdtempSync(path.join(tmpdir(), 'easytutor-hex-gate-'));
  mkdirSync(path.join(workspace, 'src/design'), { recursive: true });
  mkdirSync(path.join(workspace, 'public'), { recursive: true });
  writeFileSync(path.join(workspace, 'src/design/tokens.ts'), 'export {};\n');
  writeFileSync(path.join(workspace, 'tailwind.config.js'), 'module.exports = {};\n');
  writeFileSync(path.join(workspace, 'public/pdf.worker.min.mjs'), 'const color = "#abcdef";\n');
  return workspace;
}

afterEach(() => {
  if (workspace) rmSync(workspace, { recursive: true, force: true });
  workspace = undefined;
});

describe('raw hex design-token gate', () => {
  it('excludes the named vendored PDF.js worker', () => {
    const root = createWorkspace();
    const result = spawnSync(process.execPath, [gate], { cwd: root, encoding: 'utf8' });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('[NO RAW HEX] PASS');
  });

  it('still rejects authored source even when the vendored worker is present', () => {
    const root = createWorkspace();
    mkdirSync(path.join(root, 'components'));
    writeFileSync(path.join(root, 'components/theme.tsx'), 'const color = "#ABCDEF";\n');
    const result = spawnSync(process.execPath, [gate], { cwd: root, encoding: 'utf8' });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('components/theme.tsx:1: #ABCDEF');
    expect(result.stderr).not.toContain('public/pdf.worker.min.mjs');
  });
});
