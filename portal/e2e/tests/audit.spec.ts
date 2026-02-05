import { test, expect } from '@playwright/test';

test.describe('Audit Log', () => {
  test('audit page renders heading', async ({ page }) => {
    await page.goto('/audit');
    await expect(page.getByRole('heading', { name: 'Audit Log' })).toBeVisible();
  });

  test('audit page has filter controls', async ({ page }) => {
    await page.goto('/audit');
    await expect(page.getByLabel('Entity Type')).toBeVisible();
    await expect(page.getByLabel('Event Type')).toBeVisible();
    await expect(page.getByLabel('Date From')).toBeVisible();
    await expect(page.getByLabel('Date To')).toBeVisible();
  });

  test('audit page has clear button', async ({ page }) => {
    await page.goto('/audit');
    await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible();
  });

  test('event type filter accepts input', async ({ page }) => {
    await page.goto('/audit');
    const eventTypeInput = page.getByLabel('Event Type');
    await eventTypeInput.fill('policy.created');
    await expect(eventTypeInput).toHaveValue('policy.created');
  });

  test('date filters accept values', async ({ page }) => {
    await page.goto('/audit');
    const fromInput = page.getByLabel('Date From');
    const toInput = page.getByLabel('Date To');
    await fromInput.fill('2024-01-01');
    await toInput.fill('2024-12-31');
    await expect(fromInput).toHaveValue('2024-01-01');
    await expect(toInput).toHaveValue('2024-12-31');
  });

  test('audit page shows table structure', async ({ page }) => {
    await page.goto('/audit');
    await page.waitForTimeout(1000);
    const table = page.locator('table');
    const emptyState = page.getByText(/no results/i);
    await expect(table.or(emptyState)).toBeVisible();
  });
});
