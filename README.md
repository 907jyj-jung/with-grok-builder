# with-grok-builder

**Grok Bot Studio** — listen to a voice conversation, optionally inspect uploaded files, ask Grok to recommend local Grok Bots that can do real work on your computer, and **generate a runnable scaffold only after explicit human approval**.

> Built for the Grok for Builders program: a human-in-the-loop agent studio powered by xAI’s OpenAI-compatible Chat API and Voice (Speech-to-Text) API.

## Problem

People describe repetitive computer work in conversation (“every Monday I clean this CSV and draft Slack notes”), but jumping straight into an autonomous agent is risky. This project separates **understanding → recommendation → approval → generation** so nothing is written to disk until the user confirms the bot’s role and tool permissions.

## Core flow

1. **Intake** — record from the browser mic or upload audio; attach CSV/docs/code.
2. **Transcribe** — xAI STT (`POST /v1/stt`, model `grok-voice-transcribe-2.0`) when `XAI_API_KEY` is set; otherwise a deterministic **mock** transcript.
3. **Analyze & recommend** — Grok extracts goals/recurring work and proposes **1–3 bots** with tools, risks, and benefits.
4. **Approve (HITL)** — user selects a candidate, reviews permissions, and must send `explicitApproval: true`. Reject / revision feedback re-opens recommendation. **No files are generated before approval.**
5. **Generate** — writes `bot.config.json`, system prompt, and a dry-runnable Node scaffold under `./output/`.

## Quick start (no API keys)

```bash
git clone https://github.com/907jyj-jung/with-grok-builder.git
cd with-grok-builder
npm ci
npm run build
npm run start -- --mock
# open http://127.0.0.1:8787
```

CLI smoke demo (prints recommendations, proves the approval gate, then generates):

```bash
node dist/cli.js demo --mock
```

![Grok Bot Studio UI](docs/assets/studio-ui.png)

### Example mock recommendation (CLI)

```text
Recommended bots:
- Monday Ops Summarizer (bot-ops-summarizer): Reads CSV exports, drafts Slack/Notion-ready summaries, and waits for your publish approval.
- CSV Anomaly Watcher (bot-anomaly-watcher): Focuses on detecting outliers and schema drift before you share numbers.
- Meeting Follow-up Captain (bot-meeting-captain): Turns voice notes + attached docs into owner-assigned follow-ups.
Approval gate blocked early generate: Generation is blocked until the user explicitly approves a recommended bot.

Generated: ./output/monday-ops-summarizer-<id>
Artifacts: bot.config.json, README.md, package.json, src/run.mjs, SYSTEM_PROMPT.md
```

## Live mode

```bash
cp .env.example .env
# set XAI_API_KEY=xai-...
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `XAI_API_KEY` | Grok chat + xAI Speech-to-Text |
| `XAI_MODEL` | Chat model (default `grok-2-latest`) |
| `XAI_STT_MODEL` | STT model (default `grok-voice-transcribe-2.0`) |
| `GROK_BOT_STUDIO_MOCK=1` | Force mock STT + mock recommendations |

Docs: [https://docs.x.ai](https://docs.x.ai)

## Architecture

```text
public/                 Web UI (mic, uploads, cards, approve/generate)
src/
  server/               Express API + static hosting
  core/stt/             STT provider adapter (xAI | mock)
  core/grok/            Recommendation prompts + Zod validation
  core/approval.ts      Human-in-the-loop gate (unit tested)
  core/generate.ts      Scaffold writer (blocked until approved)
  cli.ts                demo / serve entrypoints
tests/                  Approval, parsing, generate, HTTP flow
```

### API sketch

- `POST /api/sessions` → create session (`mock` flag)
- `POST /api/sessions/:id/transcript` → audio upload or text
- `POST /api/sessions/:id/files` → document uploads
- `POST /api/sessions/:id/recommend` → Grok / mock candidates
- `POST /api/sessions/:id/approve` → requires `explicitApproval: true`
- `POST /api/sessions/:id/reject` → reject or request revision
- `POST /api/sessions/:id/generate` → **403 until approved**

## How Grok is used

- **Speech-to-Text**: xAI Voice API multipart ` /v1/stt ` when keys exist.
- **Recommendation**: Chat Completions (OpenAI-compatible) with JSON schema validation via Zod.
- **Safety**: mock providers keep CI/demos key-free; generation is a hard gate on approval state.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Watch server on `:8787` |
| `npm run build` | Compile + copy `public/` |
| `npm test` | Vitest (approval + API flow) |
| `npm run ci` | typecheck + lint + test + build |
| `node dist/cli.js demo --mock` | End-to-end mock demo |

## Roadmap

- [ ] Streaming mic → realtime STT websocket
- [ ] Richer file parsers (PDF/DOCX)
- [ ] One-click “apply revision” that re-prompts with prior candidate diffs
- [ ] Signed approval receipts for audit logs
- [ ] Export scaffolds compatible with hosted Grok Bot runtimes as they evolve

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Issue templates live in `.github/ISSUE_TEMPLATE/`.

## License

[MIT](./LICENSE)

---

## 한국어 요약

**with-grok-builder (Grok Bot Studio)**는 음성 대화와 업로드 파일을 분석해, 내 컴퓨터에서 실제 업무를 도울 **Grok Bot 후보**를 추천하고, 사용자가 권한 범위를 **명시적으로 승인한 뒤에만** 설정/스캐폴드를 생성하는 도구입니다.

- 키 없이 데모: `npm run build && npm run start -- --mock` → `http://127.0.0.1:8787`
- STT: xAI Voice API 사용 가능 시 연동, 아니면 mock 어댑터
- 승인 전 파일 생성 금지 (단위 테스트 + API 403으로 검증)
- 라이선스: MIT
