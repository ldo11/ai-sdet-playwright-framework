import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 4173);
const DEMO_EMAIL = process.env.DEMO_USER_EMAIL ?? 'reviewer@example.test';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD ?? 'DemoPass!2026';

/**
 * @typedef {{
 *   id: string,
 *   reference: string,
 *   claimant: string,
 *   category: 'Medical' | 'Dental' | 'Vision' | 'Pharmacy',
 *   amount: number,
 *   status: 'Pending' | 'Approved' | 'Rejected',
 *   notes: string,
 *   createdAt: string
 * }} Claim
 */

const VALID_CATEGORIES = new Set(['Medical', 'Dental', 'Vision', 'Pharmacy']);
const VALID_STATUSES = new Set(['Pending', 'Approved', 'Rejected']);
const ALLOWED_TRANSITIONS = new Map([
  ['Pending', new Set(['Approved', 'Rejected', 'Pending'])],
  ['Approved', new Set(['Approved'])],
  ['Rejected', new Set(['Rejected', 'Pending'])]
]);

function createSeedClaims() {
  return [
    {
      id: 'clm-1001',
      reference: 'CLM-2026-1001',
      claimant: 'Synthetic Member A',
      category: 'Medical',
      amount: 420.5,
      status: 'Pending',
      notes: 'Outpatient wellness check (synthetic fixture)',
      createdAt: '2026-01-10T09:00:00.000Z'
    },
    {
      id: 'clm-1002',
      reference: 'CLM-2026-1002',
      claimant: 'Synthetic Member B',
      category: 'Dental',
      amount: 185.0,
      status: 'Approved',
      notes: 'Routine preventive cleaning (synthetic fixture)',
      createdAt: '2026-01-11T10:30:00.000Z'
    },
    {
      id: 'clm-1003',
      reference: 'CLM-2026-1003',
      claimant: 'Synthetic Member C',
      category: 'Vision',
      amount: 310.25,
      status: 'Rejected',
      notes: 'Missing itemized receipt (synthetic fixture)',
      createdAt: '2026-01-12T14:15:00.000Z'
    }
  ];
}

/** @type {Claim[]} */
let claims = createSeedClaims();
let seq = 1004;
/** @type {Map<string, { email: string, name: string }>} */
const sessions = new Map();

function resetState() {
  claims = createSeedClaims();
  seq = 1004;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

function getSession(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (sessions.has(token)) return { token, user: sessions.get(token) };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.session_token && sessions.has(cookies.session_token)) {
    return { token: cookies.session_token, user: sessions.get(cookies.session_token) };
  }
  return null;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 64 * 1024) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function validateNewClaim(body) {
  const errors = [];
  const claimant = typeof body.claimant === 'string' ? body.claimant.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const amount = typeof body.amount === 'number' ? body.amount : Number(body.amount);
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

  if (claimant.length < 2 || claimant.length > 80) {
    errors.push('Claimant name must be between 2 and 80 characters.');
  }
  if (!VALID_CATEGORIES.has(category)) {
    errors.push('Category must be one of Medical, Dental, Vision, Pharmacy.');
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 500_000) {
    errors.push('Amount must be a positive number up to 500000.');
  }
  if (notes.length > 300) {
    errors.push('Notes must be 300 characters or fewer.');
  }
  return { errors, claimant, category, amount: Number(amount.toFixed(2)), notes };
}

const staticHtml = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `127.0.0.1:${PORT}`}`);
  const method = req.method ?? 'GET';
  const pathname = url.pathname;

  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok', claimsCount: claims.length });
  }

  if (method === 'POST' && pathname === '/api/test/reset') {
    resetState();
    return sendJson(res, 200, { status: 'reset', claimsCount: claims.length });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message === 'PAYLOAD_TOO_LARGE' ? 'Payload too large.' : 'Invalid JSON body.' });
    }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (email !== DEMO_EMAIL.toLowerCase() || password !== DEMO_PASSWORD) {
      return sendJson(res, 401, { error: 'Invalid credentials.' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    const user = { email: DEMO_EMAIL, name: 'QA Reviewer' };
    sessions.set(token, user);
    return sendJson(
      res,
      200,
      { token, user },
      { 'Set-Cookie': `session_token=${token}; HttpOnly; SameSite=Lax; Path=/` }
    );
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    const session = getSession(req);
    if (session) sessions.delete(session.token);
    return sendJson(
      res,
      200,
      { status: 'logged_out' },
      { 'Set-Cookie': 'session_token=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }
    );
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    const session = getSession(req);
    if (!session) return sendJson(res, 401, { error: 'Authentication required.' });
    return sendJson(res, 200, { user: session.user });
  }

  if (pathname.startsWith('/api/claims')) {
    const session = getSession(req);
    if (!session) return sendJson(res, 401, { error: 'Authentication required.' });

    if (method === 'GET' && pathname === '/api/claims') {
      const status = url.searchParams.get('status')?.trim();
      const search = url.searchParams.get('search')?.trim().toLowerCase();
      let result = claims;
      if (status && status !== 'All') {
        if (!VALID_STATUSES.has(status)) {
          return sendJson(res, 400, { error: 'Invalid status filter.' });
        }
        result = result.filter((c) => c.status === status);
      }
      if (search) {
        result = result.filter(
          (c) =>
            c.claimant.toLowerCase().includes(search) ||
            c.reference.toLowerCase().includes(search) ||
            c.category.toLowerCase().includes(search)
        );
      }
      return sendJson(res, 200, { items: result, total: result.length });
    }

    if (method === 'POST' && pathname === '/api/claims') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message === 'PAYLOAD_TOO_LARGE' ? 'Payload too large.' : 'Invalid JSON body.' });
      }
      const { errors, claimant, category, amount, notes } = validateNewClaim(body);
      if (errors.length > 0) return sendJson(res, 400, { error: errors.join(' '), errors });

      const idNum = seq++;
      const claim = {
        id: `clm-${idNum}`,
        reference: `CLM-2026-${idNum}`,
        claimant,
        category,
        amount,
        status: 'Pending',
        notes,
        createdAt: new Date().toISOString()
      };
      claims.unshift(claim);
      return sendJson(res, 201, claim);
    }

    const idMatch = pathname.match(/^\/api\/claims\/([a-z0-9-]+)$/i);
    if (idMatch) {
      const id = idMatch[1];
      const index = claims.findIndex((c) => c.id === id);
      if (index === -1) return sendJson(res, 404, { error: 'Claim not found.' });

      if (method === 'GET') {
        return sendJson(res, 200, claims[index]);
      }

      if (method === 'PATCH') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          return sendJson(res, 400, { error: err.message === 'PAYLOAD_TOO_LARGE' ? 'Payload too large.' : 'Invalid JSON body.' });
        }
        const current = claims[index];
        if (typeof body.status === 'string') {
          if (!VALID_STATUSES.has(body.status)) {
            return sendJson(res, 400, { error: 'Invalid status value.' });
          }
          const allowed = ALLOWED_TRANSITIONS.get(current.status);
          if (!allowed || !allowed.has(body.status)) {
            return sendJson(res, 409, {
              error: `Cannot transition claim from ${current.status} to ${body.status}.`
            });
          }
          current.status = body.status;
        }
        if (typeof body.notes === 'string') {
          if (body.notes.trim().length > 300) {
            return sendJson(res, 400, { error: 'Notes must be 300 characters or fewer.' });
          }
          current.notes = body.notes.trim();
        }
        return sendJson(res, 200, current);
      }

      if (method === 'DELETE') {
        const [removed] = claims.splice(index, 1);
        return sendJson(res, 200, { deleted: true, id: removed.id });
      }
    }

    return sendJson(res, 404, { error: 'Endpoint not found.' });
  }

  if (method === 'GET' && (pathname === '/' || pathname === '/login' || pathname === '/claims')) {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    });
    return res.end(staticHtml);
  }

  return sendJson(res, 404, { error: 'Not found.' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Claims Review SUT listening on http://127.0.0.1:${PORT}`);
});
