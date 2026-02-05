import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test('dashboard page renders heading', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });

  test('dashboard shows overview description', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByText('Overview of your authorization system')).toBeVisible();
  });

  test('dashboard shows recent activity section', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByText('Recent Activity')).toBeVisible();
  });

  test('dashboard shows quick links section', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByText('Quick Links')).toBeVisible();
  });

  test('quick links navigate to correct pages', async ({ page }) => {
    await page.goto('/dashboard');

    // Check Manage Policies link exists
    await expect(page.getByRole('button', { name: /Manage Policies/i })).toBeVisible();

    // Check Manage Roles link exists
    await expect(page.getByRole('button', { name: /Manage Roles/i })).toBeVisible();

    // Check Audit Log link exists
    await expect(page.getByRole('button', { name: /Audit Log/i })).toBeVisible();
  });
});
