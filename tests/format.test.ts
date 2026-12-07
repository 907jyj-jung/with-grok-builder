import { describe, expect, it } from "vitest";
import {
  formatIssueReport,
  formatPullRequestReport,
} from "../src/report/format.js";
import type {
  IssueTriageReport,
  PullRequestReviewReport,
} from "../src/types.js";

const issueReport: IssueTriageReport = {
  repository: "acme/demo",
  generatedAt: "2026-03-12T00:00:00.000Z",
  mode: "mock",
  model: "grok-2-latest",
  issuesAnalyzed: 1,
  results: [
    {
      number: 1,
      title: "Example",
      summary: "Short summary",
      priority: "P1",
      suggestedLabels: ["bug"],
      rationale: "Because",
      nextActions: ["Fix it"],
    },
  ],
  overallNotes: "All good",
};

const prReport: PullRequestReviewReport = {
  repository: "acme/demo",
  generatedAt: "2026-03-12T00:00:00.000Z",
  mode: "mock",
  model: "grok-2-latest",
  result: {
    number: 3,
    title: "Improve retries",
    summary: "Looks solid",
    riskLevel: "low",
    strengths: ["tests"],
    concerns: ["docs"],
    testGaps: ["e2e"],
    suggestedReviewersFocus: ["client.ts"],
    mergeRecommendation: "Approve",
  },
};

describe("formatters", () => {
  it("serializes issue reports to json", () => {
    expect(JSON.parse(formatIssueReport(issueReport, "json"))).toEqual(
      issueReport,
    );
  });

  it("renders text issue reports", () => {
    const text = formatIssueReport(issueReport, "text");
    expect(text).toContain("Issue triage · acme/demo");
    expect(text).toContain("#1");
  });

  it("renders text PR reports", () => {
    const text = formatPullRequestReport(prReport, "text");
    expect(text).toContain("PR review · acme/demo#3");
    expect(text).toContain("Approve");
  });
});
