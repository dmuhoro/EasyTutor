import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { createSpaServer } from '../serve-dist-spa.mjs';

const server = createSpaServer();
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});

const address = server.address();
if (!address || typeof address === 'string') throw new Error('Could not bind local export server');
const output = join(process.cwd(), 'public', 'screenshots');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const [name, viewport] of [
    ['easytutor-mobile.png', { width: 390, height: 844 }],
    ['easytutor-desktop.png', { width: 1280, height: 800 }],
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${address.port}/login`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: join(output, name), fullPage: false });
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}
console.log('[PWA screenshots] Captured signed-out /login at 390x844 and 1280x800.');
