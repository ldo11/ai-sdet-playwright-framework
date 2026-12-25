# ADR 001: In-Repo Deterministic System Under Test (SUT)

## Status
Accepted

## Context
Public UI automation portfolios frequently rot when coupled to external demo sites or hosted databases that rate-limit, change markup, or go offline.

## Decision
Ship a zero-dependency Node.js HTTP server (`sut/server.mjs`) and accessible HTML SPA (`sut/public/index.html`) inside the repository, started automatically by Playwright's `webServer` configuration. Provide a `/api/test/reset` endpoint and deterministic seed records representing synthetic claims.

## Consequences
- **Pros:** 100% reproducible local and CI runs; zero external credentials; fast cold start (<1s).
- **Cons:** Does not simulate distributed database contention; complemented by `page.route` fault-injection tests.
