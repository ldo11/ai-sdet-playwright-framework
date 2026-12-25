import { test, expect } from '../../src/fixtures/testFixtures.js';
import { buildClaim } from '../../src/factories/claimFactory.js';

test.describe('Claims API Contract & Security Checks', () => {
  test('[REQ-001][TC-011] unauthenticated requests to /api/claims return 401', async ({ request }) => {
    const res = await request.get('/api/claims');
    expect(res.status()).toBe(401);
  });

  test('[REQ-002][TC-012] enforces positive amount boundary and rejects unknown category', async ({ request, authToken }) => {
    const badRes = await request.post('/api/claims', {
      headers: { Authorization: `Bearer ${authToken}` },
      data: { claimant: 'Boundary Tester', category: 'InvalidCat', amount: -5 }
    });
    expect(badRes.status()).toBe(400);
    const body = (await badRes.json()) as { errors: string[] };
    expect(body.errors.length).toBeGreaterThanOrEqual(2);
  });

  test('[REQ-004][TC-013] rejects invalid state transition Approved -> Rejected with 409', async ({ request, authToken }) => {
    const createdRes = await request.post('/api/claims', {
      headers: { Authorization: `Bearer ${authToken}` },
      data: buildClaim({ category: 'Pharmacy', amount: 88.5 })
    });
    expect(createdRes.status()).toBe(201);
    const created = (await createdRes.json()) as { id: string };

    const approveRes = await request.patch(`/api/claims/${created.id}`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: { status: 'Approved' }
    });
    expect(approveRes.status()).toBe(200);

    const illegalRes = await request.patch(`/api/claims/${created.id}`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: { status: 'Rejected' }
    });
    expect(illegalRes.status()).toBe(409);

    await request.delete(`/api/claims/${created.id}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
  });

  test('[REQ-003][TC-014] unknown claim id returns 404 without leaking internals', async ({ request, authToken }) => {
    const res = await request.get('/api/claims/clm-does-not-exist', {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    expect(res.status()).toBe(404);
    const text = await res.text();
    expect(text).not.toContain('at ');
  });
});
