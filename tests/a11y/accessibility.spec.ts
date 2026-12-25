import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('WCAG 2.1 A/AA Accessibility', () => {
  test('[REQ-006][TC-009] login view has zero axe A/AA violations', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await page.goto(`${baseURL}/login`);
    await expect(page.getByRole('heading', { name: 'Sign in to Claims Review' })).toBeVisible();

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    await context.close();
  });

  test('[REQ-006][TC-010] authenticated claims view has zero axe A/AA violations', async ({ page }) => {
    await page.goto('/claims');
    await expect(page.getByRole('heading', { name: 'Claims Queue' })).toBeVisible();

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });
});
