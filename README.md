# with-grok-builder

**grok-triage** — a TypeScript CLI that pulls GitHub issues / pull requests and asks [xAI Grok](https://docs.x.ai) (OpenAI-compatible API) to produce maintainer-ready triage and review reports.

> Built for the [Grok for Builders](https://grok.com) developer program: a practical, testable open-source tool that shows how Grok accelerates repository hygiene.

## Problem

Open-source maintainers burn hours every week reading noisy issue trackers and large PRs. Priority is implicit, labels drift, and review notes are inconsistent across contributors. **grok-triage** turns raw GitHub metadata into structured action lists:

- Issue summaries with **P0–P3 priority** and suggested labels
- Concrete next actions for maintainers
- PR review briefs covering risk, strengths, concerns, and merge guidance

## Features

- `grok-triage issues <owner/repo>` — triage open issues
- `grok-triage pr <owner/repo> <number>` — PR review summary
- `--mock` fixture mode (no API keys) for demos and CI
- `--dry-run` to fetch real GitHub data while skipping Grok calls
- Text + JSON output formats
- Strict TypeScript, ESLint, Vitest, and GitHub Actions CI

## Requirements

- Node.js 20+
- Optional: `XAI_API_KEY` for live Grok calls ([console.x.ai](https://console.x.ai/))
- Optional: `GITHUB_TOKEN` for private repos / higher rate limits

## Install

```bash
git clone https://github.com/907jyj-jung/with-grok-builder.git
cd with-grok-builder
npm ci
cp .env.example .env   # set XAI_API_KEY for live mode
npm run build
npm link               # optional: expose `grok-triage` globally
```

## Quick start (no keys)

```bash
npm run build
node dist/cli.js issues 907jyj-jung/with-grok-builder --mock
node dist/cli.js pr acme/demo 12 --mock --json
```

### Example output

```text
Issue triage · 907jyj-jung/with-grok-builder
mode=mock  model=grok-2-latest  issues=3  at=2026-03-12T12:00:00.000Z

 P0   #61  Rate-limit retries for GitHub API are too aggressive
  summary : GitHub secondary rate-limit handling retries too quickly and wastes remaining quota.
  labels  : bug, performance, reliability
  why     : Affects all live triage runs under load; likely to cause intermittent CI/maintainer failures.
  next    : Confirm reproduction with mocked 403 secondary rate limit; Ship exponential backoff + jitter; Add regression test for retry spacing

 P1   #42  CLI crashes when repository has zero open issues
  summary : Empty open-issue list crashes the CLI instead of returning a clean empty report.
  labels  : bug, good first issue, ux
  why     : Breaks first-run experience for quiet repositories; small surface area for a new contributor.
  next    : Guard zero-length responses; Print a friendly empty-state message

notes: Mock triage highlights reliability work (#61) as the top priority, followed by empty-state UX and Markdown export.
```

## Live usage

```bash
export XAI_API_KEY=xai-...
# optional
export GITHUB_TOKEN=ghp_...
export XAI_MODEL=grok-2-latest

node dist/cli.js issues owner/repo --limit 15
node dist/cli.js pr owner/repo 128 --format json
```

Dry-run (real GitHub fetch, no Grok call):

```bash
node dist/cli.js issues owner/repo --dry-run
```

## Architecture

```text
src/
  cli.ts                 # Commander entrypoint
  config.ts              # env + flag resolution
  commands/              # issues / pr orchestration
  github/                # Octokit client + repo parsing
  grok/                  # OpenAI-compatible xAI client + prompts + JSON schemas
  mock/                  # deterministic fixtures for demos/tests
  report/                # text / JSON formatters
tests/                   # Vitest unit tests (API mocked / fixtures)
.github/workflows/ci.yml # typecheck + lint + test + build + smoke
```

Data flow:

1. Parse `owner/repo` (or URL)
2. Fetch issues/PR via GitHub REST (`--mock` uses fixtures)
3. Build a structured prompt for Grok
4. Call `https://api.x.ai/v1` with the official OpenAI SDK (`baseURL` override)
5. Validate JSON with Zod and render a report

## How Grok is used

- **API**: xAI OpenAI-compatible Chat Completions (`XAI_API_KEY`, default model `grok-2-latest`)
- **Issues**: Grok ranks severity, proposes labels, and lists maintainer next steps
- **PRs**: Grok summarizes risk, strengths/concerns, test gaps, and merge recommendation
- **Safety**: live mode requires a key; CI and demos use `--mock` so no secrets are needed

See [docs.x.ai](https://docs.x.ai) for current models and limits.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev -- issues acme/demo --mock` | Run CLI via tsx |
| `npm run build` | Emit `dist/` |
| `npm test` | Vitest unit tests |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run ci` | Full local CI gate |

## Roadmap

- [ ] Markdown / SARIF export for weekly maintainer digests
- [ ] Apply suggested labels via GitHub API with `--apply` (opt-in)
- [ ] Comment draft review summaries onto PRs
- [ ] Streaming progress UI for large repositories
- [ ] Eval suite comparing Grok models on triage quality

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Bug and feature templates live under `.github/ISSUE_TEMPLATE/`.

## License

[MIT](./LICENSE)

---

## 한국어 요약

**with-grok-builder**는 GitHub 이슈/PR을 가져와 xAI Grok으로 요약·우선순위·라벨 제안·리뷰 브리핑을 만드는 TypeScript CLI입니다.

- 설치: `npm ci && npm run build`
- 키 없이 데모: `node dist/cli.js issues owner/repo --mock`
- 실제 분석: `.env`에 `XAI_API_KEY` 설정 후 `issues` / `pr` 명령 실행
- 품질 장치: 엄격한 TypeScript, ESLint, Vitest(모킹), GitHub Actions CI
- 라이선스: MIT
