import { expect, test } from '@playwright/test';

test('desktop login controls expose a visible pointer-hover state', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'desktop interaction proof runs at desktop width');

  await page.goto('/login');
  const main = page.getByRole('main');
  await expect(main).toBeVisible();

  const signIn = page.getByRole('button', { name: 'Sign In', exact: true }).last();
  await expect(signIn).toBeVisible();
  const targetSizes = await page.locator('a, button, [role="button"], [role="link"], input, textarea, select').evaluateAll((elements) =>
    elements.filter((element) => {
      const style = getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
    }).map((element) => {
      const rect = element.getBoundingClientRect();
      return { tag: element.tagName, name: element.getAttribute('aria-label') ?? element.textContent?.trim(), width: rect.width, height: rect.height };
    }),
  );
  expect(targetSizes.length).toBeGreaterThan(0);
  expect(targetSizes.filter(({ width, height }) => width < 44 || height < 44)).toEqual([]);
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
