# Contributing

1. Fork or branch from `main`.
2. Ensure every new test includes a valid `[REQ-###][TC-###]` tag matching `quality/requirements.json`.
3. If an AI assistant drafted any test code, complete [`docs/ai-draft-review-checklist.md`](docs/ai-draft-review-checklist.md) before opening a PR.
4. Run `npm run typecheck && npm run test:unit && npm run test:e2e` locally.
5. Never commit real credentials, tokens, PHI, or PII.
