import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const manifestPath = join(root, 'dist', 'manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const failures = [];
const pass = (label) => console.log(`[PWA audit] PASS ${label}`);
const fail = (label) => failures.push(label);

if (manifest.name && manifest.short_name) pass('manifest has name and short_name'); else fail('manifest name/short_name missing');
if (manifest.start_url === '/' && manifest.scope === '/' && manifest.display === 'standalone') pass('root scope, start URL, standalone display'); else fail('invalid start_url/scope/display');

const pngDimensions = async (relative) => {
  const path = join(root, 'dist', relative.replace(/^\//, ''));
  const bytes = await readFile(path);
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a') throw new Error(`not a PNG: ${relative}`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

for (const size of [192, 512]) {
  const icon = manifest.icons?.find((item) => item.sizes === `${size}x${size}` && item.type === 'image/png');
  if (!icon) { fail(`required ${size}px PNG icon missing`); continue; }
  try {
    const dimensions = await pngDimensions(icon.src);
    if (dimensions.width === size && dimensions.height === size) pass(`${size}px icon exists and dimensions match`);
    else fail(`${size}px icon dimensions are ${dimensions.width}x${dimensions.height}`);
  } catch (error) { fail(String(error)); }
}

for (const formFactor of ['narrow', 'wide']) {
  const shot = manifest.screenshots?.find((item) => item.form_factor === formFactor);
  if (!shot || shot.type !== 'image/png') { fail(`${formFactor} screenshot missing`); continue; }
  try {
    const { width, height } = await pngDimensions(shot.src);
    const declared = shot.sizes === `${width}x${height}`;
    const min = Math.min(width, height);
    const validRatio = Math.max(width, height) / min <= 2.3;
    if (width >= 320 && height >= 320 && declared && validRatio) pass(`${formFactor} screenshot ${width}x${height} exists and meets dimension/aspect checks`);
    else fail(`${formFactor} screenshot dimensions/aspect/declared sizes invalid (${width}x${height}, sizes=${shot.sizes})`);
  } catch (error) { fail(String(error)); }
}

const html = await readFile(join(root, 'dist', 'index.html'), 'utf8');
if (/rel=["']manifest["']/.test(html)) pass('exported app shell links the manifest'); else fail('manifest link missing from dist/index.html');
for (const asset of ['service-worker.js']) {
  try { await stat(join(root, 'dist', asset)); pass(`${asset} exists in export`); }
  catch { fail(`${asset} missing from export`); }
}

if (failures.length) {
  for (const failure of failures) console.error(`[PWA audit] FAIL ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[PWA audit] Installability asset checks passed. Browser/device installation UI is not measured by this audit.');
}
