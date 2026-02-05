import { test, expect } from '@playwright/test';

test.describe('Policy Management', () => {
  test('policies page renders heading', async ({ page }) => {
    await page.goto('/policies');
    await expect(page.getByRole('heading', { name: 'Policies' })).toBeVisible();
  });

  test('policies page has new policy button', async ({ page }) => {
    await page.goto('/policies');
    await expect(page.getByRole('link', { name: /New Policy/i })).toBeVisible();
  });

  test('new policy button navigates to create form', async ({ page }) => {
    await page.goto('/policies');
    await page.getByRole('link', { name: /New Policy/i }).click();
    await expect(page).toHaveURL('/policies/new');
    await expect(page.getByRole('heading', { name: 'Create Policy' })).toBeVisible();
  });

  test('create policy form has required fields', async ({ page }) => {
    await page.goto('/policies/new');
    await expect(page.getByLabel(/Name/i)).toBeVisible();
    await expect(page.getByText(/Policy Type/i)).toBeVisible();
    await expect(page.getByLabel(/Change Notes/i)).toBeVisible();
  });

  test('policies page shows table structure', async ({ page }) => {
    await page.goto('/policies');
    // Wait for loading to finish (skeleton or table)
    await page.waitForTimeout(1000);
    // The table or empty state should be present
    const table = page.locator('table');
    const emptyState = page.getByText(/no results/i);
    await expect(table.or(emptyState)).toBeVisible();
  });
});
