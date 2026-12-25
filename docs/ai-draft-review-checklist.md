# AI-Draft Test Review Checklist

Use this mandatory human review gate whenever an AI assistant drafts or modifies a Playwright test, Page Object, or fixture in this repository.

## 1. Traceability & Scope
- [ ] Test title includes a valid `[REQ-###][TC-###]` tag matching `quality/requirements.json`.
- [ ] Test verifies one clear behavior tied to the requirement — no bloated multi-feature journeys.
- [ ] No fabricated business rules, endpoints, or fields absent from the SUT contract.

## 2. Selector Stability & Accessibility
- [ ] Uses semantic role/label locators (`getByRole`, `getByLabel`, `getByText`) over fragile CSS/XPath chains.
- [ ] No arbitrary `waitForTimeout()` calls; relies on Playwright web-first assertions (`expect(locator)...`).
- [ ] Avoids `force: true` clicks unless a documented UX defect requires it.

## 3. Determinism & Isolation
- [ ] Creates its own test data via `src/factories/` or `seededClaim` fixture and cleans up in teardown.
- [ ] Safe under parallel execution and sharding (`--shard=1/2`, `2/2`).
- [ ] Zero dependence on external third-party URLs or live customer environments.

## 4. Oracle Strength
- [ ] Asserts concrete expected values, HTTP status codes, and state transitions — not vague "truthy" checks.
- [ ] Negative tests assert both error status/alert visibility and absence of side effects.

## 5. Privacy & Security
- [ ] Uses synthetic fixture data only — zero PHI, PII, emails, or real credentials.
- [ ] Reads environment overrides from `process.env`; never commits tokens or secrets.
- [ ] Output from `npm run triage` is treated as a hypothesis — humans confirm before closing or filing defects.
