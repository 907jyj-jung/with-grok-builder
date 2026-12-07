import type {
  IssueSummary,
  IssueTriageReport,
  PullRequestReviewReport,
  PullRequestSummary,
  RepoRef,
} from "../types.js";

export function getMockIssues(ref: RepoRef): IssueSummary[] {
  const base = `https://github.com/${ref.owner}/${ref.repo}/issues`;
  return [
    {
      number: 42,
      title: "CLI crashes when repository has zero open issues",
      state: "open",
      author: "maintainer-alice",
      labels: ["bug", "good first issue"],
      createdAt: "2026-03-01T10:00:00Z",
      updatedAt: "2026-03-10T08:30:00Z",
      body: "Running `grok-triage issues owner/repo` against an empty tracker throws TypeError instead of printing a friendly message.",
      comments: 3,
      url: `${base}/42`,
    },
    {
      number: 57,
      title: "Support exporting triage reports as Markdown files",
      state: "open",
      author: "contributor-bob",
      labels: ["enhancement"],
      createdAt: "2026-03-05T14:20:00Z",
      updatedAt: "2026-03-11T19:05:00Z",
      body: "Maintainers want `grok-triage issues --format md --out report.md` so reports can be attached to weekly sync notes.",
      comments: 7,
      url: `${base}/57`,
    },
    {
      number: 61,
      title: "Rate-limit retries for GitHub API are too aggressive",
      state: "open",
      author: "ops-cara",
      labels: ["bug", "performance"],
      createdAt: "2026-03-08T09:12:00Z",
      updatedAt: "2026-03-12T01:44:00Z",
      body: "On secondary rate limits the client retries every 100ms and burns the remaining quota. Need exponential backoff with jitter.",
      comments: 5,
      url: `${base}/61`,
    },
  ];
}

export function getMockPullRequest(
  ref: RepoRef,
  number: number,
): PullRequestSummary {
  return {
    number,
    title: "Add exponential backoff for GitHub rate limits",
    state: "open",
    author: "contributor-bob",
    draft: false,
    createdAt: "2026-03-11T16:00:00Z",
    updatedAt: "2026-03-12T12:00:00Z",
    body: "Implements retry helper with jittered exponential backoff and unit tests. Related to #61.",
    base: "main",
    head: "feat/github-backoff",
    additions: 186,
    deletions: 24,
    changedFiles: 5,
    labels: ["bug", "performance"],
    url: `https://github.com/${ref.owner}/${ref.repo}/pull/${number}`,
    files: [
      {
        filename: "src/github/client.ts",
        status: "modified",
        additions: 72,
        deletions: 11,
        patch:
          "@@ -10,6 +10,40 @@\n+async function withBackoff<T>(fn: () => Promise<T>): Promise<T> {\n+  // jittered exponential backoff\n+}",
      },
      {
        filename: "tests/github-client.test.ts",
        status: "added",
        additions: 90,
        deletions: 0,
      },
      {
        filename: "README.md",
        status: "modified",
        additions: 24,
        deletions: 3,
      },
    ],
  };
}

export function buildMockIssueReport(
  ref: RepoRef,
  model: string,
): IssueTriageReport {
  const issues = getMockIssues(ref);
  return {
    repository: `${ref.owner}/${ref.repo}`,
    generatedAt: new Date().toISOString(),
    mode: "mock",
    model,
    issuesAnalyzed: issues.length,
    results: [
      {
        number: 61,
        title: issues[2]!.title,
        summary:
          "GitHub secondary rate-limit handling retries too quickly and wastes remaining quota.",
        priority: "P0",
        suggestedLabels: ["bug", "performance", "reliability"],
        rationale:
          "Affects all live triage runs under load; likely to cause intermittent CI/maintainer failures.",
        nextActions: [
          "Confirm reproduction with mocked 403 secondary rate limit",
          "Ship exponential backoff + jitter",
          "Add regression test for retry spacing",
        ],
      },
      {
        number: 42,
        title: issues[0]!.title,
        summary:
          "Empty open-issue list crashes the CLI instead of returning a clean empty report.",
        priority: "P1",
        suggestedLabels: ["bug", "good first issue", "ux"],
        rationale:
          "Breaks first-run experience for quiet repositories; small surface area for a new contributor.",
        nextActions: [
          "Guard zero-length responses",
          "Print a friendly empty-state message",
        ],
      },
      {
        number: 57,
        title: issues[1]!.title,
        summary:
          "Users want Markdown export so triage output can be shared in weekly notes.",
        priority: "P2",
        suggestedLabels: ["enhancement", "docs"],
        rationale:
          "High demand but not blocking core triage flow; fits cleanly after JSON/text formatters.",
        nextActions: [
          "Add --format md and --out path options",
          "Document sample output in README",
        ],
      },
    ],
    overallNotes:
      "Mock triage highlights reliability work (#61) as the top priority, followed by empty-state UX and Markdown export.",
  };
}

export function buildMockPrReport(
  ref: RepoRef,
  number: number,
  model: string,
): PullRequestReviewReport {
  const pr = getMockPullRequest(ref, number);
  return {
    repository: `${ref.owner}/${ref.repo}`,
    generatedAt: new Date().toISOString(),
    mode: "mock",
    model,
    result: {
      number: pr.number,
      title: pr.title,
      summary:
        "Adds jittered exponential backoff around GitHub API calls with focused unit tests and docs.",
      riskLevel: "medium",
      strengths: [
        "Addresses a concrete production failure mode",
        "Includes dedicated unit coverage for retry timing",
        "Scope stays within the GitHub client boundary",
      ],
      concerns: [
        "Need to verify max-attempt capping to avoid long hangs in CI",
        "Ensure secondary rate-limit headers are respected when present",
      ],
      testGaps: [
        "Integration test with Octokit plugin / nock-style fixture",
        "Assert total wall-clock budget under repeated failures",
      ],
      suggestedReviewersFocus: [
        "Retry loop correctness",
        "Timeout / abort signal propagation",
        "Docs accuracy for operator-facing flags",
      ],
      mergeRecommendation:
        "Approve after confirming max retries and AbortSignal wiring; otherwise request changes.",
    },
  };
}
