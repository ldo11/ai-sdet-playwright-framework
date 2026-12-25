# ADR 002: API-Driven `storageState` Auth & Fixture Composition

## Status
Accepted

## Context
Repeating UI login forms before every E2E test wastes CI time and amplifies flake across unrelated specs.

## Decision
Authenticate once in `tests/auth.setup.ts` via `POST /api/auth/login`, save the resulting cookies into `.auth/user.json`, and inject `storageState` into the `chromium` project. Compose per-test data setup and teardown with Playwright custom fixtures (`src/fixtures/testFixtures.ts`).

## Consequences
- **Pros:** Faster sharded execution; clear separation between authentication tests and feature tests; clean teardown.
- **Cons:** Requires explicit unauthenticated context creation for negative auth and login-page accessibility checks.
