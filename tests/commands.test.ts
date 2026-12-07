import { describe, expect, it } from "vitest";
import { runIssuesCommand } from "../src/commands/issues.js";
import { runPrCommand } from "../src/commands/pr.js";

describe("CLI commands (mock mode)", () => {
  it("issues --mock returns text report", async () => {
    const output = await runIssuesCommand({
      repo: "907jyj-jung/with-grok-builder",
      mock: true,
      limit: 3,
    });

    expect(output).toContain("Issue triage");
    expect(output).toContain("mode=mock");
    expect(output).toContain("#61");
  });

  it("issues --mock --json returns parseable JSON", async () => {
    const output = await runIssuesCommand({
      repo: "907jyj-jung/with-grok-builder",
      mock: true,
      json: true,
    });
    const parsed = JSON.parse(output) as {
      mode: string;
      results: unknown[];
    };
    expect(parsed.mode).toBe("mock");
    expect(parsed.results.length).toBeGreaterThan(0);
  });

  it("pr --mock returns review summary", async () => {
    const output = await runPrCommand({
      repo: "acme/demo",
      number: 12,
      mock: true,
    });

    expect(output).toContain("PR review");
    expect(output).toContain("#12");
    expect(output).toContain("recommendation:");
  });
});
