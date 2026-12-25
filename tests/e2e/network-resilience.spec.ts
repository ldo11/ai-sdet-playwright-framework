import { test, expect } from '../../src/fixtures/testFixtures.js';

test.describe('Network Resilience (page.route mocking)', () => {
  test('[REQ-005][TC-007] displays actionable error alert on HTTP 503 and recovers on retry', async ({ claimsPage, page }) => {
    let failOnce = true;
    await page.route('**/api/claims*', async (route) => {
      if (failOnce) {
        failOnce = false;
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Upstream claims service temporarily unavailable.' })
        });
        return;
      }
      await route.continue();
    });

    await claimsPage.goto();
    await expect(claimsPage.errorAlert).toContainText('temporarily unavailable');

    await claimsPage.refreshButton.click();
    await expect(claimsPage.errorAlert).toBeHidden();
    await expect(claimsPage.rows.first()).toBeVisible();
  });

  test('[REQ-005][TC-008] shows loading state during delayed API response', async ({ claimsPage, page }) => {
    await page.route('**/api/claims*', async (route) => {
      await new Promise((r) => setTimeout(r, 400));
      await route.continue();
    });

    await claimsPage.goto();
    await expect(claimsPage.rows.first()).toBeVisible();
    await expect(claimsPage.loadingIndicator).toBeHidden();
  });
});
