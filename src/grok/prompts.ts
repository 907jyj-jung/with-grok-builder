import type { IssueSummary, PullRequestSummary } from "../types.js";

export function buildIssueTriagePrompt(
  repository: string,
  issues: IssueSummary[],
): string {
  const payload = issues.map((issue) => ({
    number: issue.number,
    title: issue.title,
    author: issue.author,
    labels: issue.labels,
    comments: issue.comments,
    updatedAt: issue.updatedAt,
    body: truncate(issue.body, 1200),
    url: issue.url,
  }));

  return [
    "You are a staff open-source maintainer helping triage GitHub issues.",
    `Repository: ${repository}`,
    "For each issue, return priority (P0-P3), a short summary, suggested labels, rationale, and concrete next actions.",
    "Prefer actionable maintainer guidance over generic advice.",
    "Respond with JSON only matching this schema:",
    JSON.stringify(
      {
        results: [
          {
            number: 0,
            title: "string",
            summary: "string",
            priority: "P0|P1|P2|P3",
            suggestedLabels: ["string"],
            rationale: "string",
            nextActions: ["string"],
          },
        ],
        overallNotes: "string",
      },
      null,
      2,
    ),
    "Issues:",
    JSON.stringify(payload, null, 2),
  ].join("\n\n");
}

export function buildPullRequestReviewPrompt(
  repository: string,
  pr: PullRequestSummary,
): string {
  const files = pr.files.map((file) => ({
    filename: file.filename,
    status: file.status,
    additions: file.additions,
    deletions: file.deletions,
    patch: file.patch ? truncate(file.patch, 2000) : undefined,
  }));

  return [
    "You are a principal engineer reviewing a GitHub pull request for a maintainer.",
    `Repository: ${repository}`,
    "Produce a concise review summary: risks, strengths, concerns, test gaps, reviewer focus areas, and merge recommendation.",
    "Respond with JSON only matching this schema:",
    JSON.stringify(
      {
        number: 0,
        title: "string",
        summary: "string",
        riskLevel: "low|medium|high",
        strengths: ["string"],
        concerns: ["string"],
        testGaps: ["string"],
        suggestedReviewersFocus: ["string"],
        mergeRecommendation: "string",
      },
      null,
      2,
    ),
    "Pull request metadata:",
    JSON.stringify(
      {
        number: pr.number,
        title: pr.title,
        author: pr.author,
        draft: pr.draft,
        base: pr.base,
        head: pr.head,
        additions: pr.additions,
        deletions: pr.deletions,
        changedFiles: pr.changedFiles,
        labels: pr.labels,
        body: truncate(pr.body, 1500),
        url: pr.url,
        files,
      },
      null,
      2,
    ),
  ].join("\n\n");
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max)}…`;
}
