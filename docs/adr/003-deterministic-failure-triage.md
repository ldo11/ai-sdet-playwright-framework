# ADR 003: Deterministic Failure Triage Over LLM Verdicts

## Status
Accepted

## Context
CI pipelines need fast, consistent failure categorization (`product-defect`, `test-defect`, `environment`, `flaky`) without introducing nondeterministic LLM calls, API key requirements, or data-egress risk.

## Decision
Implement a pure rule-based classifier (`src/triage/classifier.ts`) that consumes Playwright JSON reports and emits structured bucket counts, rule IDs, confidence levels, and recommended human actions. Validate it with offline fixture reports and unit tests.

## Consequences
- **Pros:** Zero cost, zero secret dependency, deterministic outputs across reruns, auditable rules.
- **Cons:** Unknown signatures fall back to `low` confidence for human review rather than guessing creatively.
