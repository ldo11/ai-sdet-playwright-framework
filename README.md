<p align="center">
  <img src="assets/social-preview.svg" alt="ai-sdet-playwright-framework banner" width="100%">
</p>

# ai-sdet-playwright-framework

[![CI](https://github.com/ldo11/ai-sdet-playwright-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/ldo11/ai-sdet-playwright-framework/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](tsconfig.json)
[![Playwright](https://img.shields.io/badge/Playwright-1.66-2ead33.svg)](playwright.config.ts)

A production-minded **TypeScript + Playwright** test automation framework built around a deterministic in-repo **Claims Review Portal** (synthetic data, zero real PHI/PII). It demonstrates layered Page/Component Objects, API-driven `storageState` auth, `page.route` fault injection, `@axe-core/playwright` WCAG A/AA checks, sharded CI reporting, `[REQ-###][TC-###]` traceability tagging, an AI-draft human review checklist, and a deterministic failure-triage CLI.

---

## Problem

UI automation suites commonly suffer from four recurring failure modes:
1. **External demo dependency flake** — tests break because a third-party site changes or rate-limits.
2. **Weak separation of concerns** — raw selectors leak into specs, and UI login repeats on every test.
3. **Unreviewed AI-generated tests** — brittle locators, missing oracles, and no requirement links.
4. **Slow failure triage** — teams spend time guessing whether a red CI job is a product bug, test defect, env issue, or flake.

---

## Architecture & Design

```mermaid
flowchart LR
  SUT["In-Repo Claims SUT (SPA + REST)"] --> SETUP["API Auth Setup (storageState)"]
  SETUP --> SUITE["Playwright Shards (1/2 & 2/2) · UI · API · Mock · Axe A11y"]
  POM["Pages · Components · Fixtures · Factories"] --> SUITE
  SUITE --> OUT["Blob / HTML / JSON / JUnit + Failure Traces"]
  OUT --> TRIAGE["Deterministic Triage CLI (product · test · env · flaky)"]
  OUT --> TRACE["Traceability Gate (REQ -> TC -> Result)"]
  REQ["quality/requirements.json"] --> TRACE
```

### Architectural Decision Records (ADRs)
- [ADR 001: In-Repo Deterministic SUT](docs/adr/001-in-repo-deterministic-sut.md)
- [ADR 002: API-Driven `storageState` Auth & Fixture Composition](docs/adr/002-api-auth-storagestate-fixtures.md)
- [ADR 003: Deterministic Failure Triage Over LLM Verdicts](docs/adr/003-deterministic-failure-triage.md)

---

## Quickstart (Under 5 Minutes)

```bash
git clone https://github.com/ldo11/ai-sdet-playwright-framework.git
cd ai-sdet-playwright-framework
npm install
npx playwright install chromium

# 1. Typecheck + unit tests (triage classifier & traceability builder)
npm run typecheck
npm run test:unit

# 2. Run Playwright E2E, network-mock, API, and WCAG A/AA accessibility suites
npm run test:e2e

# 3. Generate requirement-to-test-to-result summary from the real run
npm run traceability

# 4. Demo deterministic failure triage against offline failure fixtures
npm run triage -- fixtures/reports/sample-failures.json test-results/sample-triage.json
```

### Run via Docker
```bash
docker build -t ai-sdet-playwright-framework .
docker run --rm ai-sdet-playwright-framework
```

---

## Demo Evidence

- **UI E2E (`tests/e2e/claims-workflow.spec.ts`):** 6 tests covering claim creation, validation, status/search filtering, approve/reject/reopen transitions, and sign-out.
- **Network Resilience (`tests/e2e/network-resilience.spec.ts`):** 2 tests using `page.route` for HTTP 503 recovery and delayed loading state.
- **Accessibility (`tests/a11y/accessibility.spec.ts`):** 2 `@axe-core/playwright` WCAG 2.1 A/AA gates (login + authenticated claims views).
- **API Contract (`tests/api/claims-api.spec.ts`):** 4 direct REST checks (401 auth gate, negative/boundary 400s, invalid transition 409, clean 404).
- **Triage & Traceability Unit Tests (`tests/unit/triage.test.ts`):** 5 unit tests validating all 4 triage buckets (`product-defect`, `test-defect`, `environment`, `flaky`), fallback rules, orphan/unknown REQ detection, and failed-requirement status aggregation.
- **CI Quality Gates:** Sharded Playwright blob reports merged into HTML + JSON reports, enforced `REQ → TC` traceability gate in GitHub Actions step summaries, and end-to-end containerized test execution (`docker build` + `docker run`).

---

## AI Guardrails

- **Human review gate:** Any AI-drafted test must pass [`docs/ai-draft-review-checklist.md`](docs/ai-draft-review-checklist.md) before merge.
- **Deterministic verdicts:** AI is never used to decide pass/fail in CI. Failure triage uses auditable regex/state rules with explicit confidence levels (`high` / `medium` / `low`).
- **Privacy:** Synthetic claims fixtures only; zero real PHI, PII, or employer data.

---

## Roadmap (Next)
- Add cross-browser matrix job (`firefox`, `webkit`) on nightly schedule.
- Add visual regression snapshot gate for core claims table states.
- Export triage markdown summaries directly as GitHub Actions job step summaries.
