import { test as setup, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const authFile = '.auth/user.json';
const DEMO_EMAIL = process.env.DEMO_USER_EMAIL ?? 'reviewer@example.test';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD ?? 'DemoPass!2026';

setup('authenticate via API and persist storageState', async ({ page, request }) => {
  fs.mkdirSync(path.dirname(authFile), { recursive: true });
  const res = await request.post('/api/auth/login', {
    data: { email: DEMO_EMAIL, password: DEMO_PASSWORD }
  });
  expect(res.ok(), `API auth setup failed with HTTP ${res.status()}`).toBeTruthy();

  await page.context().storageState({ path: authFile });
  // Ensure cookie from APIRequestContext is persisted into browser context
  const cookies = (await request.storageState()).cookies;
  await page.context().addCookies(cookies);
  await page.goto('/claims');
  await expect(page.getByRole('heading', { name: 'Claims Queue' })).toBeVisible();
  await page.context().storageState({ path: authFile });
});
