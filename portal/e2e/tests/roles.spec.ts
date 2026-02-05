import { test, expect } from '@playwright/test';

test.describe('Role Management', () => {
  test('roles page renders heading', async ({ page }) => {
    await page.goto('/roles');
    await expect(page.getByRole('heading', { name: 'Roles' })).toBeVisible();
  });

  test('roles page has new role button', async ({ page }) => {
    await page.goto('/roles');
    await expect(page.getByRole('link', { name: /New Role/i })).toBeVisible();
  });

  test('new role button navigates to create form', async ({ page }) => {
    await page.goto('/roles');
    await page.getByRole('link', { name: /New Role/i }).click();
    await expect(page).toHaveURL('/roles/new');
    await expect(page.getByRole('heading', { name: 'Create Role' })).toBeVisible();
  });

  test('create role form has required fields', async ({ page }) => {
    await page.goto('/roles/new');
    await expect(page.getByLabel(/Name/i)).toBeVisible();
    await expect(page.getByLabel(/Description/i)).toBeVisible();
  });

  test('roles page shows table structure', async ({ page }) => {
    await page.goto('/roles');
    await page.waitForTimeout(1000);
    const table = page.locator('table');
    const emptyState = page.getByText(/no results/i);
    await expect(table.or(emptyState)).toBeVisible();
  });
});
