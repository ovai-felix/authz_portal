import { test, expect } from '@playwright/test';

test.describe('AI Policy Generation', () => {
  test('generate page renders heading', async ({ page }) => {
    await page.goto('/ai/generate');
    await expect(page.getByRole('heading', { name: 'Generate Policy' })).toBeVisible();
  });

  test('generate page has form fields', async ({ page }) => {
    await page.goto('/ai/generate');
    await expect(page.getByLabel(/Description/i)).toBeVisible();
    await expect(page.getByText(/Policy Type/i)).toBeVisible();
    await expect(page.getByLabel(/Additional Constraints/i)).toBeVisible();
  });

  test('generate button is disabled with short description', async ({ page }) => {
    await page.goto('/ai/generate');
    const descInput = page.getByLabel(/Description/i);
    await descInput.fill('short');
    const generateBtn = page.getByRole('button', { name: /Generate Policy/i });
    await expect(generateBtn).toBeDisabled();
  });

  test('generate page shows placeholder for results', async ({ page }) => {
    await page.goto('/ai/generate');
    await expect(page.getByText(/Generated policy will appear here/i)).toBeVisible();
  });
});
