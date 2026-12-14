import { expect, test } from '@playwright/test';

/**
 * Desktop launch + critical-nav smoke (Sprint 125, W4).
 *
 * Runs on the `desktop-1280` project (`test:e2e:desktop`). Serves the
 * production web export (`dist/`, the same bundle the Electron shell loads
 * when packaged) and asserts the signed-out launch path renders without a
 * P0 breakage: `/login` paints its main landmark and auth controls, and the
 * viewport has no horizontal overflow at 1280 px. Observable app behavior
 * only — no Electron APIs, no secrets, no hosted writes.
 */
test('desktop launch smoke: login renders with no horizontal overflow at 1280', async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'desktop launch smoke runs at desktop width');

  await page.goto('/login');
  const main = page.getByRole('main');
  await expect(main).toBeVisible();

  await expect(page.getByRole('button', { name: 'Sign In', exact: true }).last()).toBeVisible();
  await expect(
    page.getByRole('button', { name: /Continue with Google/i }),
  ).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
