# Contributing

Thanks for contributing to **with-grok-builder**.

## Development setup

```bash
git clone https://github.com/907jyj-jung/with-grok-builder.git
cd with-grok-builder
npm ci
cp .env.example .env   # optional for live Grok calls
npm run ci
```

## Workflow

1. Create a focused branch from `main`.
2. Prefer small, logical commits.
3. Add or update unit tests for behavior changes.
4. Run `npm run ci` before opening a PR.
5. Use `--mock` in examples whenever a real `XAI_API_KEY` is not required.

## Coding guidelines

- TypeScript strict mode is required.
- Keep network boundaries in `src/github` and `src/grok`.
- Do not commit secrets, `.env`, or real API keys.
- Prefer deterministic fixtures for tests and demos.

## Pull requests

- Describe the problem and the approach.
- Include sample CLI output when UX changes.
- Link related issues.

## Reporting security issues

Please do not file public issues for vulnerabilities that involve secret handling.
Email the repository owner privately with reproduction details.
