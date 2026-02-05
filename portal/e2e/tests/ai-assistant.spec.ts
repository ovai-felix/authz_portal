import { test, expect } from '@playwright/test';

test.describe('AI Assistant Hub', () => {
  test('AI hub page renders heading', async ({ page }) => {
    await page.goto('/ai');
    await expect(page.getByRole('heading', { name: 'AI Assistant' })).toBeVisible();
  });

  test('AI hub page has capability cards', async ({ page }) => {
    await page.goto('/ai');
    await expect(page.getByText('Generate Policy')).toBeVisible();
    await expect(page.getByText('Chat Assistant')).toBeVisible();
    await expect(page.getByText('Optimize Policies')).toBeVisible();
  });

  test('AI hub page has search bar', async ({ page }) => {
    await page.goto('/ai');
    await expect(page.getByPlaceholder(/search policies/i)).toBeVisible();
  });

  test('generate card links to generate page', async ({ page }) => {
    await page.goto('/ai');
    await page.getByText('Generate Policy').click();
    await expect(page).toHaveURL('/ai/generate');
  });

  test('chat card links to chat page', async ({ page }) => {
    await page.goto('/ai');
    await page.getByText('Chat Assistant').click();
    await expect(page).toHaveURL('/ai/chat');
  });
});
