import { expect, test } from '@playwright/test';

test('desktop login controls expose a visible pointer-hover state', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'desktop interaction proof runs at desktop width');

  await page.goto('/login');
  const main = page.getByRole('main');
  await expect(main).toBeVisible();

  const signIn = page.getByRole('button', { name: 'Sign In', exact: true }).last();
  await expect(signIn).toBeVisible();
  const before = await signIn.evaluate((element) => getComputedStyle(element).filter);
  await signIn.hover();
  const after = await signIn.evaluate((element) => getComputedStyle(element).filter);
  expect(after).toBe('brightness(1.06)');
  expect(after).not.toBe(before);

  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement?.matches(':focus-visible') ?? false);
  expect(focused).toBe(true);
  const focusOutline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineWidth);
  expect(focusOutline).toBe('2px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
