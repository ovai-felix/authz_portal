import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test('sidebar is visible', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('aside')).toBeVisible();
  });

  test('sidebar shows brand name', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByText('AuthZ Portal')).toBeVisible();
  });

  test('sidebar has Dashboard link', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('aside').getByRole('link', { name: /Dashboard/i })).toBeVisible();
  });

  test('sidebar has Policies link', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('aside').getByRole('link', { name: /Policies/i })).toBeVisible();
  });

  test('sidebar navigation works', async ({ page }) => {
    await page.goto('/dashboard');

    // Navigate to Policies
    await page.locator('aside').getByRole('link', { name: /Policies/i }).click();
    await expect(page).toHaveURL('/policies');
    await expect(page.getByRole('heading', { name: 'Policies' })).toBeVisible();
  });

  test('sidebar shows role-gated items for owner', async ({ page }) => {
    // Stub auth has Portal:Owner which expands to all roles
    await page.goto('/dashboard');
    await expect(page.locator('aside').getByRole('link', { name: /Roles/i })).toBeVisible();
    await expect(page.locator('aside').getByRole('link', { name: /Audit Log/i })).toBeVisible();
    await expect(page.locator('aside').getByRole('link', { name: /Users/i })).toBeVisible();
  });

  test('root path redirects to dashboard', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
