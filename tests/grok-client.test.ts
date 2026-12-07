import { describe, expect, it, vi } from "vitest";
import { extractJson, GrokClient } from "../src/grok/client.js";
import type { IssueSummary, PullRequestSummary } from "../src/types.js";

const sampleIssue: IssueSummary = {
  number: 1,
  title: "Broken empty state",
  state: "open",
  author: "alice",
  labels: ["bug"],
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-02T00:00:00Z",
  body: "details",
  comments: 1,
  url: "https://github.com/acme/demo/issues/1",
};

const samplePr: PullRequestSummary = {
  number: 9,
  title: "Fix retries",
  state: "open",
  author: "bob",
  draft: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-02T00:00:00Z",
  body: "changes",
  base: "main",
  head: "fix",
  additions: 10,
  deletions: 2,
  changedFiles: 2,
  labels: [],
  url: "https://github.com/acme/demo/pull/9",
  files: [
    {
      filename: "src/a.ts",
      status: "modified",
      additions: 10,
      deletions: 2,
    },
  ],
};

describe("extractJson", () => {
  it("parses raw and fenced JSON", () => {
    expect(extractJson('{"ok":true}')).toEqual({ ok: true });
    expect(extractJson('```json\n{"ok":1}\n```')).toEqual({ ok: 1 });
  });
});

describe("GrokClient mock/dry-run", () => {
  it("returns fixture triage in mock mode without network", async () => {
    const client = new GrokClient({
      baseUrl: "https://api.x.ai/v1",
      model: "grok-2-latest",
      mock: true,
    });

    const report = await client.triageIssues(
      { owner: "acme", repo: "demo" },
      [sampleIssue],
    );

    expect(report.mode).toBe("mock");
    expect(report.results.length).toBeGreaterThan(0);
    expect(report.results[0]?.priority).toMatch(/^P[0-3]$/);
  });

  it("returns dry-run placeholders from provided issues", async () => {
    const client = new GrokClient({
      baseUrl: "https://api.x.ai/v1",
      model: "grok-2-latest",
      dryRun: true,
    });

    const report = await client.triageIssues(
      { owner: "acme", repo: "demo" },
      [sampleIssue],
    );

    expect(report.mode).toBe("dry-run");
    expect(report.results).toHaveLength(1);
    expect(report.results[0]?.number).toBe(1);
  });

  it("returns mock PR review without calling OpenAI", async () => {
    const create = vi.fn();
    const client = new GrokClient({
      apiKey: "should-not-be-used",
      baseUrl: "https://api.x.ai/v1",
      model: "grok-2-latest",
      mock: true,
    });

    const report = await client.reviewPullRequest(
      { owner: "acme", repo: "demo" },
      samplePr,
    );

    expect(create).not.toHaveBeenCalled();
    expect(report.result.number).toBe(9);
    expect(report.result.riskLevel).toMatch(/low|medium|high/);
  });
});
