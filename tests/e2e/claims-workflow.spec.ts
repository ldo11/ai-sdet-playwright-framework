import { test, expect } from '../../src/fixtures/testFixtures.js';
import { buildClaim } from '../../src/factories/claimFactory.js';

test.describe('Claims UI Workflows', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ request }) => {
    const res = await request.post('/api/test/reset');
    expect(res.ok()).toBeTruthy();
  });

  test('[REQ-002][TC-001] creates a new synthetic claim via form component', async ({ claimsPage }) => {
    const claim = buildClaim({ category: 'Dental', amount: 275.5 });
    await claimsPage.goto();
    await claimsPage.form.submitClaim(claim);

    await expect(claimsPage.statusBanner).toContainText('created');
    await expect(claimsPage.rowByText(claim.claimant)).toContainText('Dental');
    await expect(claimsPage.rowByText(claim.claimant)).toContainText('$275.50');
    await expect(claimsPage.rowByText(claim.claimant)).toContainText('Pending');
  });

  test('[REQ-002][TC-002] rejects invalid claim submission with validation alert', async ({ claimsPage }) => {
    await claimsPage.goto();
    await claimsPage.form.submitClaim({ claimant: 'A', category: 'Medical', amount: 0, notes: '' });

    await expect(claimsPage.errorAlert).toBeVisible();
    await expect(claimsPage.errorAlert).toContainText('Claimant name');
  });

  test('[REQ-003][TC-003] filters claims queue by status and search term', async ({ claimsPage }) => {
    await claimsPage.goto();
    await claimsPage.statusFilter.selectOption('Approved');
    await expect(claimsPage.rows).toHaveCount(1);
    await expect(claimsPage.rows.first()).toContainText('Synthetic Member B');

    await claimsPage.statusFilter.selectOption('All');
    await claimsPage.searchInput.fill('CLM-2026-1003');
    await expect(claimsPage.rows).toHaveCount(1);
    await expect(claimsPage.rows.first()).toContainText('Vision');
  });

  test('[REQ-004][TC-004] approves a pending claim and locks actions', async ({ claimsPage, seededClaim }) => {
    await claimsPage.goto();
    await expect(claimsPage.rowByText(seededClaim.reference)).toContainText('Pending');
    await claimsPage.approveClaim(seededClaim.reference);

    await expect(claimsPage.statusBanner).toContainText('Approved');
    await expect(claimsPage.rowByText(seededClaim.reference)).toContainText('Finalized');
  });

  test('[REQ-004][TC-005] rejects and reopens a claim', async ({ claimsPage, seededClaim }) => {
    await claimsPage.goto();
    await claimsPage.rejectClaim(seededClaim.reference);
    await expect(claimsPage.rowByText(seededClaim.reference)).toContainText('Rejected');

    await claimsPage.rowByText(seededClaim.reference).getByRole('button', { name: /Reopen/ }).click();
    await expect(claimsPage.rowByText(seededClaim.reference)).toContainText('Pending');
  });

  test('[REQ-001][TC-006] signs out and returns to login view', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const isolatedPage = await context.newPage();
    await isolatedPage.goto(`${baseURL}/login`);
    await isolatedPage.getByLabel('Email').fill(process.env.DEMO_USER_EMAIL ?? 'reviewer@example.test');
    await isolatedPage.getByLabel('Password').fill(process.env.DEMO_USER_PASSWORD ?? 'DemoPass!2026');
    await isolatedPage.getByRole('button', { name: 'Sign in' }).click();
    await expect(isolatedPage.locator('#user-greeting')).toContainText('QA Reviewer');
    await isolatedPage.getByRole('button', { name: 'Sign out' }).click();
    await expect(isolatedPage.getByRole('heading', { name: 'Sign in to Claims Review' })).toBeVisible();
    await context.close();
  });
});
