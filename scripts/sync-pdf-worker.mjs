#!/usr/bin/env node
/**
 * Copy pdf.js's worker into `public/` so the web build serves it at
 * `/pdf.worker.min.mjs`. `lib/documentExtraction.ts` points pdf.js at that
 * path, which keeps the worker out of the app bundle and out of the entry
 * chunk (perf budget) while still allowing local, on-device PDF extraction.
 *
 * The asset is generated, not committed: it is listed in `.gitignore` and
 * re-synced on install/dev/build. Failing here is deliberate — a web build
 * with no worker must not silently ship a broken PDF path.
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs');
const destination = resolve(root, 'public/pdf.worker.min.mjs');

if (!existsSync(source)) {
  console.error(
    '[pdf-worker] pdfjs-dist worker missing. Run `npm install` before building.',
  );
  process.exit(1);
}

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
console.log('[pdf-worker] synced pdf.worker.min.mjs into public/');
