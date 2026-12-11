import { expect, type Page } from '@playwright/test';

interface OnboardingOptions {
  learningPath: string;
  learningLevel: string;
  goal: string;
}

export async function completeOnboarding(
  page: Page,
  { learningPath, learningLevel, goal }: OnboardingOptions,
): Promise<void> {
  await expect(page.getByText('Choose your learning path')).toBeVisible();
  await page.getByText(learningPath, { exact: true }).click();
  await page.getByText('Get Started', { exact: true }).click();
  await expect(page).toHaveURL(/\/setup-wizard/);

  await page.getByText('Kenya', { exact: true }).click();
  await page.getByText('Continue', { exact: true }).last().click();
  await expect(page.getByText('2 · Your level')).toBeVisible();
  await page.getByText(learningLevel, { exact: true }).click();
  await page.getByText('Continue', { exact: true }).last().click();
  await expect(page.getByText('3 · Curriculum track')).toBeVisible();
  await page.getByText('Custom / Self-Directed', { exact: true }).click();
  await page.getByText('Continue', { exact: true }).last().click();
  await expect(page.getByText('4 · Goal & exam date')).toBeVisible();
  await page.locator('textarea').first().fill(goal);
  await page.locator('input[placeholder="Select a date"]').fill('2026-12-31');
  await page.getByText('Continue', { exact: true }).last().click();
  await expect(page.getByText('5 · Daily study time')).toBeVisible();
  await page.getByText('Continue', { exact: true }).last().click();
  await expect(page.getByText('6 · Language & data')).toBeVisible();
  await page.getByText('Continue', { exact: true }).last().click();
  await expect(page.getByText('7 · Review')).toBeVisible();
  await page.getByText('Continue', { exact: true }).last().click();
  await expect(page.getByText('Setup complete!')).toBeVisible();
  await page.getByText('Start Learning', { exact: true }).click();
  await expect(page.getByText('Flagship learning', { exact: true })).toBeVisible();
}
