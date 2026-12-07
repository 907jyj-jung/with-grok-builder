import type { SttProvider, SttRequest, SttResult } from "./types.js";

const DEFAULT_TRANSCRIPT = [
  "I keep copying CSV sales exports into Google Sheets every Monday,",
  "then drafting a short Slack summary for the team.",
  "I also paste the same numbers into a Notion page for leadership.",
  "I want a local Grok Bot that can read the CSV, write the summary,",
  "and prepare drafts — but it should never post without my approval.",
].join(" ");

export class MockSttProvider implements SttProvider {
  readonly id = "mock" as const;

  async transcribe(request: SttRequest): Promise<SttResult> {
    const hint = request.filename.toLowerCase();
    const text = hint.includes("standup")
      ? "In standup I mentioned triaging GitHub issues and drafting PR review notes after each sprint planning."
      : DEFAULT_TRANSCRIPT;

    return {
      text,
      provider: "mock",
      language: request.language || "en",
      durationSec: Math.max(1, Math.round(request.buffer.byteLength / 16000)),
    };
  }
}
