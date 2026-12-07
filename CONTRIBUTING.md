# Contributing

Thanks for contributing to **with-grok-builder** (Grok Bot Studio).

## Development setup

```bash
git clone https://github.com/907jyj-jung/with-grok-builder.git
cd with-grok-builder
npm ci
cp .env.example .env   # optional for live Grok / STT
npm run ci
npm run dev            # http://127.0.0.1:8787
```

## Workflow

1. Branch from `main` with a focused change.
2. Keep commits logical and small.
3. Cover approval-gate and recommendation parsing with unit tests.
4. Run `npm run ci` before opening a PR.
5. Prefer mock mode (`GROK_BOT_STUDIO_MOCK=1` or UI toggle) whenever keys are unnecessary.

## Safety rules

- **Never generate scaffolds without explicit approval** (`explicitApproval: true`).
- Do not commit `.env`, API keys, or real user audio/uploads.
- Keep STT providers behind the adapter in `src/core/stt`.

## Pull requests

- Explain the user-facing flow change.
- Include a screenshot or CLI demo output when UI/UX changes.
- Link related issues.
