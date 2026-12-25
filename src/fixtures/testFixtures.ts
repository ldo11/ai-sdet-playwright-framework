import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { ClaimsPage } from '../pages/ClaimsPage.js';
import { buildClaim } from '../factories/claimFactory.js';

export interface SeededClaim {
  id: string;
  reference: string;
  claimant: string;
  category: string;
  amount: number;
  status: string;
}

interface FrameworkFixtures {
  loginPage: LoginPage;
  claimsPage: ClaimsPage;
  authToken: string;
  seededClaim: SeededClaim;
}

const DEMO_EMAIL = process.env.DEMO_USER_EMAIL ?? 'reviewer@example.test';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD ?? 'DemoPass!2026';

async function fetchAuthToken(request: APIRequestContext): Promise<string> {
  const res = await request.post('/api/auth/login', {
    data: { email: DEMO_EMAIL, password: DEMO_PASSWORD }
  });
  expect(res.ok(), `Expected login API 200, got ${res.status()}`).toBeTruthy();
  const body = (await res.json()) as { token: string };
  return body.token;
}

export const test = base.extend<FrameworkFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  claimsPage: async ({ page }, use) => {
    await use(new ClaimsPage(page));
  },
  authToken: async ({ request }, use) => {
    const token = await fetchAuthToken(request);
    await use(token);
  },
  seededClaim: async ({ request, authToken }, use) => {
    const payload = buildClaim({ claimant: `Fixture Member ${Date.now()}-${Math.floor(Math.random() * 1000)}` });
    const createRes = await request.post('/api/claims', {
      headers: { Authorization: `Bearer ${authToken}` },
      data: payload
    });
    expect(createRes.status()).toBe(201);
    const created = (await createRes.json()) as SeededClaim;
    await use(created);
    await request.delete(`/api/claims/${created.id}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
  }
});

export { expect };
